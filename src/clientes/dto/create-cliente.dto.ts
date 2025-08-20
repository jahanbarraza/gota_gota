import { IsString, IsEmail, IsOptional, IsPhoneNumber, Length } from 'class-validator';

export class CreateClienteDto {
  @IsString()
  @Length(3, 100, { message: 'El nombre debe tener entre 3 y 100 caracteres' })
  nombre: string;

  @IsEmail({}, { message: 'El correo no es válido' })
  correo: string;

  @IsPhoneNumber('CO', { message: 'El número de teléfono no es válido' })
  celular: string;

  @IsOptional()
  @IsString()
  direccion?: string;
}
