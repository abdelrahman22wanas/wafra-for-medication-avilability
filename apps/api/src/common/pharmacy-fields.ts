import { z } from 'zod';

/** What a pharmacist fills in at registration and an admin can correct later. */
export const pharmacyFields = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{8,16}$/, 'Enter the pharmacy phone number.'),
  address: z.string().trim().min(5).max(200),
  district: z.string().trim().min(2).max(60),
  // Matrouh governorate around El Alamein; catches swapped or mistyped coordinates.
  latitude: z.coerce.number().min(30.3).max(31.4),
  longitude: z.coerce.number().min(27.5).max(30),
});
