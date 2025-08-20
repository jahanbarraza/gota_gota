// usuarios/usuarios.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { Pool } from 'pg';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

@Injectable()
export class UsuariosService {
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

  async create(dto: CreateUsuarioDto) {
    const query = `
      INSERT INTO usuarios (nombre, correo, password, rol, creado_en)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING *;
    `;
    const values = [dto.nombre, dto.correo, dto.password, dto.rol];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async findAll() {
    const result = await this.pool.query('SELECT * FROM usuarios ORDER BY id DESC');
    return result.rows;
  }

  async findOne(id: number) {
    const result = await this.pool.query('SELECT * FROM usuarios WHERE id = $1', [id]);
    if (!result.rows.length) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return result.rows[0];
  }

  async update(id: number, dto: UpdateUsuarioDto) {
    const fields = Object.keys(dto).map((key, idx) => `${key}=$${idx + 1}`);
    const values = Object.values(dto);

    if (!fields.length) return this.findOne(id);

    const query = `UPDATE usuarios SET ${fields.join(', ')} WHERE id=$${fields.length + 1} RETURNING *;`;
    const result = await this.pool.query(query, [...values, id]);
    if (!result.rows.length) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return result.rows[0];
  }

  async remove(id: number) {
    const result = await this.pool.query('DELETE FROM usuarios WHERE id=$1 RETURNING *;', [id]);
    if (!result.rows.length) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return { message: 'Usuario eliminado', usuario: result.rows[0] };
  }
}
