import { IsNotEmpty, IsNumber, IsString, IsOptional } from 'class-validator';

export class CreatePagoDto {
  @IsNotEmpty()
  @IsNumber()
  id_prestamo: number;

  @IsNotEmpty()
  @IsNumber()
  monto_pagado: number;

  @IsOptional()
  @IsString()
  metodo_pago?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}
