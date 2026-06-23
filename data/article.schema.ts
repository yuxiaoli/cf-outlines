/**
 * Token statistics for tracking expected vs actual token usage
 */
export interface TokenStats {
  expected?: number;
  actual?: number;
}

/**
 * Output configuration and content for a paragraph
 */
export interface ParagraphOutput {
  content?: string;
  format: "markdown" | "text" | string;
}

/**
 * Represents a single paragraph or section in the article.
 * Can contain nested paragraphs.
 */
export interface Paragraph {
  id: string;
  
  /**
   * List of nested paragraphs/sub-sections
   */
  paragraphs?: Paragraph[];
  
  /**
   * Topic/Theme of the paragraph (主题)
   */
  topic?: string;
  
  /**
   * Style requirements, e.g., consistency (风格：连贯性要求).
   * Note: Paragraph style overwrites Article style.
   */
  style?: string;
  
  /**
   * Token usage statistics
   */
  numTokens?: TokenStats;
  
  /**
   * Section heading
   */
  heading?: string;
  
  description?: string;
  
  /**
   * Prompt used to generate this paragraph
   */
  prompt?: string;
  
  /**
   * Output content and format
   */
  output?: ParagraphOutput;
  
  /**
   * List of references used in this paragraph
   */
  references?: string[];
  
  /**
   * Additional notes
   */
  notes?: string;
}

/**
 * Represents the full article structure
 */
export interface Article {
  /**
   * List of top-level paragraphs/sections
   */
  paragraphs: Paragraph[];
  
  /**
   * Main Topic/Theme of the article (主题)
   */
  topic?: string;
  
  /**
   * Global style settings (风格)
   */
  style?: string;
  
  /**
   * Token usage statistics for the whole article
   */
  numTokens?: TokenStats;
  
  title?: string;
  author?: string;
  audience?: string;
  date?: string;
  description?: string;
  
  /**
   * Global prompt context
   */
  prompt?: string;
  
  /**
   * Language code, defaults to "en"
   */
  language?: string;
  
  references?: string[];
  notes?: string;
}
