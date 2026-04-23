import { Injectable } from '@nestjs/common'
import { PrismaService } from '@/prisma/prisma.service'

type CreateUserData = {
  name: string
  email: string
  password: string
}

type UpdateUserData = {
  name?: string
  email?: string
}

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateUserData) {
    return this.prisma.user.create({ data })
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, created_at: true },
      orderBy: { created_at: 'desc' },
    })
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, created_at: true },
    })
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } })
  }

  async update(id: string, data: UpdateUserData) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, created_at: true },
    })
  }

  async delete(id: string) {
    return this.prisma.user.delete({ where: { id } })
  }
}
