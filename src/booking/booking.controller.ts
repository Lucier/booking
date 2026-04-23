import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { BookingService } from './booking.service'
import { createBookingSchema, CreateBookingDto } from './dto/create-booking.dto'
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe'
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard'
import { CurrentUser, JwtPayload } from '@/common/decorators/current-user.decorator'

@ApiTags('Agendamentos')
@Controller('bookings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class BookingController {
  constructor(private bookingService: BookingService) {}

  @Post()
  @ApiOperation({ summary: 'Criar novo agendamento' })
  @ApiResponse({ status: 201, description: 'Agendamento criado com sucesso' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 409, description: 'Conflito de horário' })
  @ApiResponse({ status: 404, description: 'Local não encontrado' })
  async create(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createBookingSchema)) dto: CreateBookingDto,
  ) {
    return this.bookingService.create(user.sub, dto)
  }

  @Get('me')
  @ApiOperation({ summary: 'Listar agendamentos do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Agendamentos do usuário' })
  async findMyBookings(@CurrentUser() user: JwtPayload) {
    return this.bookingService.findByUserId(user.sub)
  }

  @Get('availability')
  @ApiOperation({ summary: 'Verificar disponibilidade de um local em uma data' })
  @ApiQuery({ name: 'locationId', description: 'ID do local', required: true, type: 'string' })
  @ApiQuery({
    name: 'date',
    description: 'Data no formato DD-MM-YYYY',
    required: true,
    type: 'string',
  })
  @ApiResponse({ status: 200, description: 'Slots ocupados no local e data informados' })
  async getAvailability(
    @Query('locationId') locationId: string,
    @Query('date') date: string,
  ) {
    if (!locationId || !date) {
      throw new BadRequestException('Os parâmetros locationId e date são obrigatórios')
    }
    if (!/^\d{2}-\d{2}-\d{4}$/.test(date)) {
      throw new BadRequestException('Data deve estar no formato DD-MM-YYYY')
    }
    const [day, month, year] = date.split('-')
    return this.bookingService.getAvailability(locationId, `${year}-${month}-${day}`)
  }

  @Get('location/:locationId')
  @ApiOperation({ summary: 'Listar agendamentos por local' })
  @ApiParam({
    name: 'locationId',
    description: 'ID do local',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Agendamentos do local' })
  @ApiResponse({ status: 404, description: 'Local não encontrado' })
  async findByLocation(@Param('locationId') locationId: string) {
    return this.bookingService.findByLocationId(locationId)
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os agendamentos' })
  @ApiResponse({ status: 200, description: 'Lista de agendamentos' })
  async findAll() {
    return this.bookingService.findAll()
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar agendamento por ID' })
  @ApiParam({ name: 'id', description: 'ID do agendamento', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Agendamento encontrado' })
  @ApiResponse({ status: 404, description: 'Agendamento não encontrado' })
  async findById(@Param('id') id: string) {
    return this.bookingService.findById(id)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancelar agendamento' })
  @ApiParam({ name: 'id', description: 'ID do agendamento', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Agendamento cancelado com sucesso' })
  @ApiResponse({ status: 403, description: 'Sem permissão para cancelar este agendamento' })
  @ApiResponse({ status: 404, description: 'Agendamento não encontrado' })
  async cancel(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.bookingService.cancel(id, user.sub, user.role)
  }
}
