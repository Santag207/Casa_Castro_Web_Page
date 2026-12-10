import { z } from "zod";

/** Datos de contacto. Las mismas reglas se repiten en la base de datos. */
export const contactoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, "Escribe tu nombre completo")
    .max(80, "El nombre es demasiado largo")
    .regex(/^[^<>{}\[\]\\/@:;=#$%^*|~`"_+?!&0-9]+$/, "Escribe el nombre solo con letras"),
  telefono: z
    .string()
    .trim()
    .min(1, "Escribe tu celular")
    .regex(/^[\d\s+\-()]+$/, "Usa solo números")
    .max(25, "Escribe un teléfono válido")
    .refine((t) => {
      const n = t.replace(/\D/g, "").length;
      return n >= 7 && n <= 15;
    }, "Escribe un teléfono válido"),
  email: z.string().trim().email("Revisa el correo, algo falta").max(150),
  mensaje: z.string().max(500),
});

export type Contacto = z.infer<typeof contactoSchema>;
