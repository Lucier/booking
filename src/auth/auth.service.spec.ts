import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Test } from '@nestjs/testing'
import { AuthService } from './auth.service'
import { JwtService } from '@nestjs/jwt'
import { UserRepository } from '@/user/user.repository'
import { ConflictException, UnauthorizedException } from '@nestjs/common'
import * as bcrypt from 'bcrypt'

vi.mock('bcrypt', () => ({
  hash: vi.fn().mockResolvedValue('hashed-password'),
  compare: vi.fn(),
}))

describe('AuthService', () => {
  let authService: AuthService

  const mockUserRepository = {
    findByEmail: vi.fn(),
    create: vi.fn(),
  }

  const mockJwtService = {
    signAsync: vi.fn().mockResolvedValue('mock-jwt-token'),
  }

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserRepository, useValue: mockUserRepository },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile()

    authService = module.get<AuthService>(AuthService)
    vi.clearAllMocks()
    mockJwtService.signAsync.mockResolvedValue('mock-jwt-token')
  })

  describe('register', () => {
    it('deve registrar um novo usuário com sucesso', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null)
      mockUserRepository.create.mockResolvedValue({
        id: 'user-1',
        name: 'Test User',
        email: 'test@example.com',
        password: 'hashed-password',
        role: 'USER',
        created_at: new Date(),
      })

      const result = await authService.register({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      })

      expect(result).not.toHaveProperty('password')
      expect(result.email).toBe('test@example.com')
    })

    it('deve lançar ConflictException se o email já existe', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({ id: '1', email: 'test@example.com' })

      await expect(
        authService.register({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException)
    })

    it('deve fazer hash da senha com bcrypt', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null)
      mockUserRepository.create.mockResolvedValue({
        id: 'user-1',
        name: 'Test User',
        email: 'test@example.com',
        password: 'hashed-password',
        role: 'USER',
        created_at: new Date(),
      })

      await authService.register({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      })

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10)
    })
  })

  describe('login', () => {
    it('deve retornar access_token com credenciais válidas', async () => {
      const mockUser = {
        id: 'user-1',
        name: 'Test User',
        email: 'test@example.com',
        password: 'hashed-password',
        role: 'USER',
        created_at: new Date(),
      }
      mockUserRepository.findByEmail.mockResolvedValue(mockUser)
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never)

      const result = await authService.login({
        email: 'test@example.com',
        password: 'password123',
      })

      expect(result).toHaveProperty('access_token')
      expect(result.user).not.toHaveProperty('password')
    })

    it('deve lançar UnauthorizedException se o usuário não existe', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null)

      await expect(
        authService.login({ email: 'notfound@example.com', password: 'password' }),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve lançar UnauthorizedException se a senha estiver errada', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        password: 'hashed-password',
      })
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never)

      await expect(
        authService.login({ email: 'test@example.com', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException)
    })
  })
})
