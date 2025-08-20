// clientes/clientes.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

@Injectable()
export class ClientesService {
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

  async create(dto: CreateClienteDto) {
    const query = `
      INSERT INTO clientes (nombre, direccion, celular, correo, fecha_registro)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING *;
    `;
    const values = [dto.nombre, dto.direccion, dto.celular, dto.correo];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async findAll() {
    const result = await this.pool.query('SELECT * FROM clientes ORDER BY id DESC');
    return result.rows;
  }

  async findOne(id: number) {
    const result = await this.pool.query('SELECT * FROM clientes WHERE id = $1', [id]);
    if (!result.rows.length) throw new NotFoundException(`Cliente ${id} no encontrado`);
    return result.rows[0];
  }

  async update(id: number, dto: UpdateClienteDto) {
    const fields = Object.keys(dto).map((key, idx) => `${key}=$${idx + 1}`);
    const values = Object.values(dto);

    if (!fields.length) return this.findOne(id);

    const query = `UPDATE clientes SET ${fields.join(', ')} WHERE id=$${fields.length + 1} RETURNING *;`;
    const result = await this.pool.query(query, [...values, id]);
    if (!result.rows.length) throw new NotFoundException(`Cliente ${id} no encontrado`);
    return result.rows[0];
  }

  async remove(id: number) {
    const result = await this.pool.query('DELETE FROM clientes WHERE id=$1 RETURNING *;', [id]);
    if (!result.rows.length) throw new NotFoundException(`Cliente ${id} no encontrado`);
    return { message: 'Cliente eliminado', cliente: result.rows[0] };
  }
}
