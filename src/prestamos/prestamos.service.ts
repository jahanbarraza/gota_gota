import { Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';

// ==== TIPOS FUERA DE LA CLASE (IMPORTANTE) ====
export type Frecuencia = 'DIARIO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';

export interface CreatePrestamoDto {
  cliente_id: number;
  monto: number;          // capital
  interes: number;        // % (10..20)
  cuotas: number;
  frecuencia: Frecuencia;
}

export interface UpdatePrestamoDto extends Partial<CreatePrestamoDto> {}

type PrestamoDetalle = any & {
  total_prestamo: number;
  total_pagado: number;
  saldo_pendiente: number;
};

@Injectable()
export class PrestamosService {
  private pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: 'postgres123',
    port: 5432,
  });

  // -------- Helpers --------
  private toNumber(v: any) {
    return typeof v === 'string' ? Number(v) : v;
  }

  /**
   * Calcula totales del préstamo:
   * - total_prestamo: usa columna total_pagar si existe; de lo contrario (monto * (1 + %interes))
   * - total_pagado: suma de pagos en tabla pagos
   * - saldo_pendiente: total_prestamo - total_pagado
   */
  private async calcularTotales(id: number) {
    const pRaw = await this.pool.query(`SELECT * FROM prestamos WHERE id=$1`, [id]);
    if (!pRaw.rows.length) throw new NotFoundException(`Préstamo ${id} no encontrado`);
    const p = pRaw.rows[0];

    let totalPrestamo: number;
    if (Object.prototype.hasOwnProperty.call(p, 'total_pagar') && p.total_pagar != null) {
      totalPrestamo = this.toNumber(p.total_pagar);
    } else {
      const monto = this.toNumber(p.monto);
      const interes = this.toNumber(p.interes);
      totalPrestamo = interes <= 100 ? monto * (1 + interes / 100) : monto + interes;
    }

    const sumRes = await this.pool.query(
      `SELECT COALESCE(SUM(monto_pagado),0) AS total_pagado FROM pagos WHERE id_prestamo=$1`,
      [id],
    );
    const totalPagado = this.toNumber(sumRes.rows[0].total_pagado);
    const saldoPendiente = Number((totalPrestamo - totalPagado).toFixed(2));

    return {
      prestamo: p,
      total_prestamo: Number(totalPrestamo.toFixed(2)),
      total_pagado: Number(totalPagado.toFixed(2)),
      saldo_pendiente: saldoPendiente < 0 ? 0 : saldoPendiente,
    };
  }

  // -------- CRUD básicos --------
  async create(dto: CreatePrestamoDto) {
    const { cliente_id, monto, interes, cuotas, frecuencia } = dto;

    // calcula total y valor cuota si quieres persistirlos
    const total_pagar = interes <= 100 ? monto * (1 + interes / 100) : monto + interes;
    const valor_cuota = Number((total_pagar / cuotas).toFixed(2));

    const sql = `
      INSERT INTO prestamos (cliente_id, monto, interes, cuotas, frecuencia, total_pagar, valor_cuota, estado, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,'pendiente', NOW())
      RETURNING *;
    `;
    const { rows } = await this.pool.query(sql, [
      cliente_id, monto, interes, cuotas, frecuencia, total_pagar, valor_cuota,
    ]);
    return rows[0];
  }

  async update(id: number, dto: UpdatePrestamoDto) {
    const keys = Object.keys(dto);
    if (keys.length === 0) {
      const { prestamo, total_prestamo, total_pagado, saldo_pendiente } = await this.calcularTotales(id);
      return { ...prestamo, total_prestamo, total_pagado, saldo_pendiente };
    }
    const sets = keys.map((k, i) => `${k}=$${i + 1}`).join(', ');
    const values = Object.values(dto);

    const { rows } = await this.pool.query(
      `UPDATE prestamos SET ${sets} WHERE id=$${keys.length + 1} RETURNING *;`,
      [...values, id],
    );
    if (!rows.length) throw new NotFoundException(`Préstamo ${id} no encontrado`);
    return rows[0];
  }

  async remove(id: number) {
    const { rows } = await this.pool.query(
      `DELETE FROM prestamos WHERE id=$1 RETURNING *;`, [id],
    );
    if (!rows.length) throw new NotFoundException(`Préstamo ${id} no encontrado`);
    return { message: 'Préstamo eliminado', prestamo: rows[0] };
  }

  // -------- Consultas con totales --------
  async findOne(id: number) {
    const { prestamo, total_prestamo, total_pagado, saldo_pendiente } = await this.calcularTotales(id);
    return { ...prestamo, total_prestamo, total_pagado, saldo_pendiente };
  }

  async findAll(): Promise<PrestamoDetalle[]> {
    const res = await this.pool.query(`SELECT id FROM prestamos ORDER BY id DESC`);
    const out: PrestamoDetalle[] = [];

    for (const r of res.rows) {
      const data = await this.calcularTotales(Number(r.id));
      out.push({
        ...data.prestamo,
        total_prestamo: data.total_prestamo,
        total_pagado: data.total_pagado,
        saldo_pendiente: data.saldo_pendiente,
      });
    }
    return out;
  }

  async getSaldo(prestamoId: number) {
    const { total_prestamo, total_pagado, saldo_pendiente } = await this.calcularTotales(prestamoId);
    return { prestamo_id: prestamoId, total_prestamo, total_pagado, saldo_pendiente };
  }
}
