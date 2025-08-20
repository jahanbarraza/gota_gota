// src/pagos/pagos.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Pool } from 'pg';
import { CreatePagoDto } from './dto/create-pago.dto';
import { UpdatePagoDto } from './dto/update-pago.dto';

@Injectable()
export class PagosService {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      user: 'postgres',
      host: 'localhost',
      database: 'postgres',
      password: 'postgres123',
      port: 5432,
    });
  }

  // --------- Helpers ----------
  private toNumber(v: any) { return typeof v === 'string' ? Number(v) : v; }

  private async recalcEstadoPrestamo(client: any, prestamoId: number) {
    // Bloquea el préstamo para evitar inconsistencias si llegan pagos simultáneos
    const pRow = await client.query(
      `SELECT id, total_pagar, estado 
       FROM prestamos 
       WHERE id = $1 
       FOR UPDATE`,
      [prestamoId],
    );
    if (!pRow.rows.length) throw new NotFoundException('Préstamo no encontrado');

    const totalPagar = this.toNumber(pRow.rows[0].total_pagar);

    const sumRow = await client.query(
      `SELECT COALESCE(SUM(monto_pagado),0) AS total_pagado 
       FROM pagos 
       WHERE id_prestamo = $1`,
      [prestamoId],
    );
    const totalPagado = this.toNumber(sumRow.rows[0].total_pagado);
    const saldo = Number((totalPagar - totalPagado).toFixed(2));

    // Si ya cubrió todo, márcalo pagado; si no, mantenlo activo (lógica simple)
    if (saldo <= 0 && pRow.rows[0].estado !== 'pagado') {
      await client.query(
        `UPDATE prestamos SET estado = 'pagado' WHERE id = $1`,
        [prestamoId],
      );
    } else if (saldo > 0 && pRow.rows[0].estado === 'pagado') {
      // Caso raro: si editares un pago y el saldo vuelve a ser > 0, regresa a 'activo'
      await client.query(
        `UPDATE prestamos SET estado = 'activo' WHERE id = $1`,
        [prestamoId],
      );
    }

    return { totalPagar, totalPagado, saldo, estado: saldo <= 0 ? 'pagado' : 'activo' };
  }

  // --------- CRUD ----------
  async create(dto: CreatePagoDto) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // Verifica que el préstamo exista
      const exists = await client.query('SELECT id FROM prestamos WHERE id=$1', [dto.id_prestamo]);
      if (!exists.rows.length) throw new BadRequestException('El préstamo no existe');

      const insert = await client.query(
        `INSERT INTO pagos (id_prestamo, monto_pagado, fecha_pago, metodo_pago, observaciones)
         VALUES ($1, $2, COALESCE($3, NOW()), COALESCE($4, 'efectivo'), $5)
         RETURNING *;`,
        [dto.id_prestamo, dto.monto_pagado, (dto as any).fecha_pago ?? null, dto.metodo_pago ?? null, dto.observaciones ?? null],
      );

      const recalc = await this.recalcEstadoPrestamo(client, dto.id_prestamo);
      await client.query('COMMIT');
      return { pago: insert.rows[0], ...recalc };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async findAll() {
    const result = await this.pool.query('SELECT * FROM pagos ORDER BY id DESC');
    return result.rows;
  }

  async findOne(id: number) {
    const result = await this.pool.query('SELECT * FROM pagos WHERE id = $1', [id]);
    if (!result.rows.length) throw new NotFoundException(`Pago ${id} no encontrado`);
    return result.rows[0];
  }

  async update(id: number, dto: UpdatePagoDto) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Traer pago para conocer el préstamo
      const pagoRow = await client.query('SELECT * FROM pagos WHERE id=$1 FOR UPDATE', [id]);
      if (!pagoRow.rows.length) throw new NotFoundException(`Pago ${id} no encontrado`);
      const prestamoId = pagoRow.rows[0].id_prestamo;

      // Build SET dinámico
      const fields = Object.keys(dto).map((k, i) => `${k}=$${i + 1}`);
      const values = Object.values(dto);
      if (!fields.length) {
        const recalc = await this.recalcEstadoPrestamo(client, prestamoId);
        await client.query('COMMIT');
        return { pago: pagoRow.rows[0], ...recalc };
      }

      const upd = await client.query(
        `UPDATE pagos SET ${fields.join(', ')} WHERE id=$${fields.length + 1} RETURNING *;`,
        [...values, id],
      );

      const recalc = await this.recalcEstadoPrestamo(client, prestamoId);
      await client.query('COMMIT');
      return { pago: upd.rows[0], ...recalc };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async remove(id: number) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Traer pago para conocer el préstamo
      const pagoRow = await client.query('SELECT * FROM pagos WHERE id=$1 FOR UPDATE', [id]);
      if (!pagoRow.rows.length) throw new NotFoundException(`Pago ${id} no encontrado`);
      const prestamoId = pagoRow.rows[0].id_prestamo;

      const del = await client.query('DELETE FROM pagos WHERE id=$1 RETURNING *;', [id]);
      const recalc = await this.recalcEstadoPrestamo(client, prestamoId);

      await client.query('COMMIT');
      return { eliminado: del.rows[0], ...recalc };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
}
