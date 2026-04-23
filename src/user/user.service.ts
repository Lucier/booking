import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { UserRepository } from './user.repository'
import { UpdateUserDto } from './dto/update-user.dto'

@Injectable()
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async findAll() {
    return this.userRepository.findAll()
  }

  async findById(id: string) {
    const user = await this.userRepository.findById(id)
    if (!user) {
      throw new NotFoundException('Usuário não encontrado')
    }
    return user
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findById(id)

    if (dto.email) {
      const existing = await this.userRepository.findByEmail(dto.email)
      if (existing && existing.id !== id) {
        throw new ConflictException('Email já está em uso')
      }
    }

    return this.userRepository.update(id, dto)
  }

  async delete(id: string) {
    await this.findById(id)
    return this.userRepository.delete(id)
  }
}
