import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const productos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/productos' }),
  schema: z.object({
    nombre: z.string(),
    descripcion: z.string(),
    precio: z.number(),
    imagenes: z.array(z.string()).default([]),
    material: z.string(),
    categoria: z.enum(['resina', 'filamento']),
    badge: z.string().nullable().optional(),
    specs: z.array(z.object({
      label: z.string(),
      value: z.string(),
    })).optional(),
    incluye: z.array(z.string()).optional(),
    slug: z.string(),
    destacado: z.boolean().default(false),
    orden: z.number().default(0),
  }),
});

export const collections = { productos };