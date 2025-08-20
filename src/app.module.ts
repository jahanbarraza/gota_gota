import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ClientesModule } from './clientes/clientes.module';
import { PrestamosModule } from './prestamos/prestamos.module';
import { PagosModule } from './pagos/pagos.module';
import { RutasModule } from './rutas/rutas.module';
import { ReportesModule } from './reportes/reportes.module';

@Module({
  imports: [ UsuariosModule, ClientesModule, PrestamosModule, PagosModule, RutasModule, ReportesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
