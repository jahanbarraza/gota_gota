// usuarios/dto/create-usuario.dto.ts
import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;


  @IsEmail({}, { message: 'El email no es válido' })
  correo: string;

  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @IsEnum(['SUPER_ADMIN', 'LIDER_RUTA', 'USUARIO'], { message: 'Rol no válido' })
  @IsString()
  @IsNotEmpty()
  rol: 'SUPER_ADMIN' | 'LIDER_RUTA' | 'USUARIO'
}
