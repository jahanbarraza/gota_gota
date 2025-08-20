// usuarios/entities/usuario.entity.ts
export class Usuario {
  id: number;
  nombre: string;
  correo: string;
  password: string;
  rol: 'SUPER_ADMIN' | 'LIDER_RUTA' | 'USUARIO';
  creado_en: Date;
}