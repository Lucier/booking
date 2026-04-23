import { z } from 'zod'

export const createBookingSchema = z
  .object({
    location_id: z.string().uuid('ID do local inválido'),
    date: z
      .string()
      .regex(/^\d{2}-\d{2}-\d{4}$/, 'Data deve estar no formato DD-MM-YYYY')
      .transform((val) => {
        const [day, month, year] = val.split('-')
        return `${year}-${month}-${day}`
      }),
    start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Horário deve estar no formato HH:MM'),
    end_time: z.string().regex(/^\d{2}:\d{2}$/, 'Horário deve estar no formato HH:MM'),
  })
  .refine((data) => data.start_time < data.end_time, {
    message: 'Horário de início deve ser anterior ao horário de término',
    path: ['end_time'],
  })

export type CreateBookingDto = z.infer<typeof createBookingSchema>
