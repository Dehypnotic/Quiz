import type { CategoryGroup, Question, QuestionRaw } from '../types/quiz';
import categoryIndex from './categoryIndex.json';

interface CategoryIndexEntry {
  category: string;
  files: string[];
  subcategories: { name: string; ids: string[] }[];
}

interface CategoryIndexData {
  totalQuestions: number;
  categories: CategoryIndexEntry[];
}

const typedIndex = categoryIndex as CategoryIndexData;

export const TOTAL_QUESTION_COUNT = typedIndex.totalQuestions;
export const CATEGORY_COUNT = typedIndex.categories.length;

const questionLoaders = import.meta.glob<{ default: QuestionRaw[] }>(
  './questions/*.json'
);

const fileCache = new Map<string, Question[]>();
const inFlightByFile = new Map<string, Promise<Question[]>>();

function decodeAnswerToken(token: string, expectedId: string): number {
  try {
    const bytes = Uint8Array.from(atob(token), (c) => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const sep = decoded.lastIndexOf(':');
    if (sep === -1) return 0;
    const id = decoded.slice(0, sep);
    const idx = Number(decoded.slice(sep + 1));
    if (id !== expectedId || !Number.isInteger(idx) || idx < 0 || idx > 3) {
      return 0;
    }
    return idx;
  } catch {
    return 0;
  }
}

async function loadQuestionFile(fileName: string): Promise<Question[]> {
  const cached = fileCache.get(fileName);
  if (cached) return cached;

  const existing = inFlightByFile.get(fileName);
  if (existing) return existing;

  const loader = questionLoaders[`./questions/${fileName}`];
  if (!loader) return [];

  const promise = loader()
    .then((mod) => {
      const list = Array.isArray(mod.default) ? mod.default : [];
      const parsed: Question[] = list.map((raw) => ({
        id: raw.id,
        category: raw.category,
        subcategory: raw.subcategory || 'Generelt',
        question: raw.question,
        options: raw.options,
        correctIndex: decodeAnswerToken(raw.answerToken, raw.id),
        addedAt: raw.addedAt,
      }));
      fileCache.set(fileName, parsed);
      inFlightByFile.delete(fileName);
      return parsed;
    })
    .catch((err) => {
      inFlightByFile.delete(fileName);
      throw err;
    });

  inFlightByFile.set(fileName, promise);
  return promise;
}

export async function loadQuestionsForCategories(
  categories: string[]
): Promise<Question[]> {
  const categorySet = new Set(categories);
  const filesToLoad = new Set<string>();

  for (const entry of typedIndex.categories) {
    if (categorySet.has(entry.category)) {
      for (const file of entry.files) {
        filesToLoad.add(file);
      }
    }
  }

  const loadedChunks = await Promise.all(
    [...filesToLoad].map((file) => loadQuestionFile(file))
  );

  return loadedChunks.flat().filter((q) => categorySet.has(q.category));
}

export function getCategoryGroups(
  usedQuestionIds: Set<string> = new Set()
): CategoryGroup[] {
  return typedIndex.categories.map((entry) => {
    const subcategories = entry.subcategories.map((sub) => {
      const totalCount = sub.ids.length;
      let availableCount = 0;
      for (const id of sub.ids) {
        if (!usedQuestionIds.has(id)) {
          availableCount += 1;
        }
      }
      return {
        name: sub.name,
        availableCount,
        totalCount,
      };
    });

    const totalCount = subcategories.reduce((s, sub) => s + sub.totalCount, 0);
    const availableCount = subcategories.reduce(
      (s, sub) => s + sub.availableCount,
      0
    );

    return {
      category: entry.category,
      availableCount,
      totalCount,
      subcategories,
    };
  });
}
