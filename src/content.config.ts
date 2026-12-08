import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * status: 'draft'    → visible in dev / preview only, with a review banner
 *         'approved' → published on the production site
 * Medical content must be approved by Dr. Murali before status is changed.
 */
const status = z.enum(['draft', 'approved']).default('draft');

const conditions = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/conditions' }),
  schema: z.object({
    title: z.string(),
    /** Short name for cards and breadcrumbs */
    name: z.string(),
    summary: z.string(),
    metaTitle: z.string().max(60),
    metaDescription: z.string().min(120).max(165),
    keywordCluster: z.array(z.string()),
    relatedServices: z.array(z.string()).default([]),
    status,
    reviewedBy: z.string().optional(),
    reviewedOn: z.coerce.date().optional(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().min(120).max(165),
    publishDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    relatedConditions: z.array(z.string()).default([]),
    status,
    reviewedBy: z.string().optional(),
  }),
});

export const collections = { conditions, blog };
