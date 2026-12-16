/*
 * Two collections in content/programs/: `programs`, the generated `<id>.json` records (npm run
 * build-programs), and `programNotes`, the hand-written `<id>.mdx` notes. Both are keyed by the program
 * number. The schemas are typed against the data package's types, so the script and the pages cannot drift.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import type { Program } from '@roman-explorer/data/@types/programs/Program';
import type { ProgramNote } from './@types/content/ProgramNote';

const vec2 = z.tuple([z.number(), z.number()]);

const field = z.object({
    centre: vec2,
    fovDeg: z.number().positive(),
    skycells: z.number().int().positive(),
    areaDeg2: z.number(),
    filters: z.array(z.string()),
    thumb: z.string().nullable(),
    footprint: z.object({ size: vec2, path: z.string() }),
});

const program = z.object({
    id: z.number().int(),
    title: z.string().min(1),
    car: z.string().nullable(),
    pi: z.string().nullable(),
    category: z.string().nullable(),
    elements: z.array(z.string()),
    firstDate: z.string(),
    lastDate: z.string(),
    visits: z.number().int(),
    exposures: z.number().int(),
    skycells: z.number().int(),
    areaDeg2: z.number(),
    fields: z.array(field),
}) satisfies z.ZodType<Program>;

const note = z.object({
    target: z.string().min(1),
    source: z.string().min(1),
    sourceUrl: z.url(),
}) satisfies z.ZodType<ProgramNote>;

const programs = defineCollection({
    loader: glob({ pattern: '*.json', base: './content/programs' }),
    schema: program,
});

const programNotes = defineCollection({
    loader: glob({ pattern: '*.mdx', base: './content/programs' }),
    schema: note,
});

export const collections = { programs, programNotes };
