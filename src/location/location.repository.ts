import { PrismaService } from '@/prisma/prisma.service'
import { Injectable } from '@nestjs/common'
import { CreateLocationDto } from './dto/create-location.dto'

@Injectable()
export class LocationRepository {
  constructor(private prisma: PrismaService) {}

  async create({ name }: CreateLocationDto) {
    return this.prisma.location.create({ data: { name } })
  }

  async findAll() {
    return this.prisma.location.findMany({
      orderBy: { created_at: 'desc' },
    })
  }

  async findById(id: string) {
    return this.prisma.location.findUnique({ where: { id } })
  }

  async delete(id: string) {
    return this.prisma.location.delete({ where: { id } })
  }
}
