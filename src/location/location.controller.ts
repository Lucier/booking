import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger'
import { LocationService } from './location.service'
import { createLocationSchema, CreateLocationDto } from './dto/create-location.dto'
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe'
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard'

@ApiTags('Locais')
@Controller('locations')
export class LocationController {
  constructor(private locationService: LocationService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Criar novo local/auditório' })
  @ApiResponse({
    status: 201,
    description: 'Local criado com sucesso',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string' },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  async create(@Body(new ZodValidationPipe(createLocationSchema)) dto: CreateLocationDto) {
    return this.locationService.create(dto)
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os locais/auditórios' })
  @ApiResponse({ status: 200, description: 'Lista de locais' })
  async findAll() {
    return this.locationService.findAll()
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar local por ID' })
  @ApiParam({ name: 'id', description: 'ID do local', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Local encontrado' })
  @ApiResponse({ status: 404, description: 'Local não encontrado' })
  async findById(@Param('id') id: string) {
    return this.locationService.findById(id)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover local/auditório' })
  @ApiParam({ name: 'id', description: 'ID do local', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Local removido com sucesso' })
  @ApiResponse({ status: 404, description: 'Local não encontrado' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  async delete(@Param('id') id: string) {
    return this.locationService.delete(id)
  }
}
