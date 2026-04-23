import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { UserRepository } from '@/user/user.repository'
import { RegisterDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'

@Injectable()
export class AuthService {
  constructor(
    private userRepository: UserRepository,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.userRepository.findByEmail(dto.email)
    if (existingUser) {
      throw new ConflictException('Email já está em uso')
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10)
    const user = await this.userRepository.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
    })

    const { password: _password, ...userWithoutPassword } = user
    return userWithoutPassword
  }

  async login(dto: LoginDto) {
    const user = await this.userRepository.findByEmail(dto.email)
    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas')
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password)
    if (!passwordMatch) {
      throw new UnauthorizedException('Credenciais inválidas')
    }

    const payload = { sub: user.id, email: user.email, role: user.role }
    const access_token = await this.jwtService.signAsync(payload)

    const { password: _password, ...userWithoutPassword } = user
    return { access_token, user: userWithoutPassword }
  }
}
