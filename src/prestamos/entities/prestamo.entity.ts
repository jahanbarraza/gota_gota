export class Prestamo {
  id: number;
  cliente_id: number;
  monto: number;
  interes: number;
  cuotas: number;
  frecuencia: 'DIARIO' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';
  total_pagar: number;
  valor_cuota: number;
  created_at: Date;
}
