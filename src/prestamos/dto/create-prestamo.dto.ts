import { IsNumber, IsEnum, IsInt, Min } from 'class-validator';

export class CreatePrestamoDto {
  @IsNumber()
  cliente_id: number;

  @IsNumber()
  monto: number;

  @IsNumber()
  interes: number; // % interés total sobre el monto

  @IsInt()
  @Min(1)
  cuotas: number;

  @IsEnum(['DIARIO', 'SEMANAL', 'QUINCENAL', 'MENSUAL'])
  frecuencia: 'DIARIO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';
}

