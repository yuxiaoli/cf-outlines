import type { Article, Paragraph } from '@/types/article'
import { genId } from '@/types/article'
import { chat, type ChatMessage } from './api'

interface GeneratedParagraph {
  heading: string
  topic?: string
  description?: string
  paragraphs?: GeneratedParagraph[]
}

/**
 * Ask the LLM to generate child paragraphs (an outline subtree) for a paragraph.
 * `depth` controls how many levels of nesting to recursively generate.
 */
export async function generateChildren(
  article: Article,
  node: Paragraph,
  opts: { depth?: number; count?: number } = {},
): Promise<Paragraph[]> {
  const depth = opts.depth ?? 2
  const count = opts.count ?? 3

  const articleContext = {
    title: article.title,
    topic: article.topic,
    style: article.style,
    language: article.language ?? 'en',
    audience: article.audience,
  }

  const sys: ChatMessage = {
    role: 'system',
    content:
      'You are an expert writing assistant that produces hierarchical article outlines. ' +
      'You ONLY respond with strict, minified JSON. No prose, no markdown fences.',
  }

  const user: ChatMessage = {
    role: 'user',
    content: JSON.stringify({
      instruction:
        `Generate a hierarchical outline of sub-sections for the given section. ` +
        `Produce about ${count} children per node and recurse up to ${depth} level(s) deep. ` +
        `Respond as JSON matching: ` +
        `{"paragraphs":[{"heading":string,"topic":string,"description":string,"paragraphs":[...]}]}`,
      articleContext,
      section: {
        heading: node.heading,
        topic: node.topic,
        description: node.description,
        prompt: node.prompt,
      },
      depth,
      count,
      language: articleContext.language,
    }),
  }

  const raw = await chat([sys, user], { temperature: 0.7 })
  const parsed = parseJson(raw)
  const children: GeneratedParagraph[] = Array.isArray(parsed?.paragraphs) ? parsed.paragraphs : []
  return children.map(toParagraph)
}

function toParagraph(g: GeneratedParagraph): Paragraph {
  return {
    id: genId(),
    heading: g.heading || 'Untitled',
    topic: g.topic,
    description: g.description,
    output: { format: 'markdown', content: '' },
    paragraphs: Array.isArray(g.paragraphs) && g.paragraphs.length ? g.paragraphs.map(toParagraph) : undefined,
  }
}

/** Tolerant JSON parser: strips code fences and extracts the first JSON object. */
function parseJson(text: string): { paragraphs?: GeneratedParagraph[] } {
  let t = text.trim()
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  try {
    return JSON.parse(t)
  } catch {
    const start = t.indexOf('{')
    const end = t.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(t.slice(start, end + 1))
    }
    throw new Error('LLM did not return valid JSON outline.')
  }
}
