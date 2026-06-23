export interface TokenStats {
  expected?: number
  actual?: number
}

export interface ParagraphOutput {
  content?: string
  format: 'markdown' | 'text' | string
}

export interface Paragraph {
  id: string
  paragraphs?: Paragraph[]
  topic?: string
  style?: string
  numTokens?: TokenStats
  heading?: string
  description?: string
  prompt?: string
  output?: ParagraphOutput
  references?: string[]
  notes?: string
}

export interface Article {
  paragraphs: Paragraph[]
  topic?: string
  style?: string
  numTokens?: TokenStats
  title?: string
  author?: string
  audience?: string
  date?: string
  description?: string
  prompt?: string
  language?: string
  references?: string[]
  notes?: string
}

export function emptyArticle(): Article {
  return {
    title: 'Untitled Article',
    language: 'en',
    paragraphs: [],
  }
}

let idCounter = 0
export function genId(prefix = 'p'): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`
}

export function newParagraph(): Paragraph {
  return {
    id: genId(),
    heading: 'New Section',
    output: { format: 'markdown', content: '' },
  }
}
