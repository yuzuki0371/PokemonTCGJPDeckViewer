import type { DeckData } from "../types/deck";
import type { AppError } from "../types/error";
import { ErrorType, createAppError, isQuotaExceededError } from "../types/error";
import { STORAGE_KEYS } from "../constants/storage";
import { ERROR_MESSAGES } from "../constants/messages";

interface UseLocalStorageResult {
  loadDeckList: () => { data: Array<DeckData>; error: AppError | null };
  saveDeckList: (decks: Array<DeckData>) => AppError | null;
}

type StoredDeck = Omit<DeckData, "addedAt"> & { addedAt: string };

// 保存形式はsaveDeckListが管理しているため、配列であることだけを確認する
const isStoredDeckList = (value: unknown): value is Array<StoredDeck> => Array.isArray(value);

const handleLoadError = (error: unknown): AppError => {
  if (error instanceof Error) {
    if (error instanceof SyntaxError) {
      return createAppError(ErrorType.PARSE_ERROR, ERROR_MESSAGES.STORAGE_PARSE_FAILED, error);
    }
  }

  return createAppError(
    ErrorType.STORAGE_ERROR,
    ERROR_MESSAGES.STORAGE_LOAD_FAILED,
    error instanceof Error ? error : undefined
  );
};

const handleSaveError = (error: unknown): AppError => {
  if (error instanceof Error) {
    if (isQuotaExceededError(error)) {
      return createAppError(ErrorType.QUOTA_EXCEEDED, ERROR_MESSAGES.STORAGE_QUOTA_EXCEEDED, error);
    }
  }

  return createAppError(
    ErrorType.STORAGE_ERROR,
    ERROR_MESSAGES.STORAGE_SAVE_FAILED,
    error instanceof Error ? error : undefined
  );
};

const loadDeckList = (): { data: Array<DeckData>; error: AppError | null } => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.DECK_LIST);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (!isStoredDeckList(parsed)) {
        throw new Error("Stored deck list is not an array");
      }
      const data = parsed.map(deck => ({ ...deck, addedAt: new Date(deck.addedAt) }));
      return { data, error: null };
    }
    return { data: [], error: null };
  } catch (error) {
    const appError = handleLoadError(error);
    console.error("Failed to load from localStorage:", error);
    return { data: [], error: appError };
  }
};

const saveDeckList = (decks: Array<DeckData>): AppError | null => {
  try {
    const serialized = decks.map(deck => ({
      ...deck,
      addedAt: deck.addedAt.toISOString(),
    }));
    localStorage.setItem(STORAGE_KEYS.DECK_LIST, JSON.stringify(serialized));
    return null;
  } catch (error) {
    const appError = handleSaveError(error);
    console.error("Failed to save to localStorage:", error);
    return appError;
  }
};

export const useLocalStorage = (): UseLocalStorageResult => {
  return { loadDeckList, saveDeckList };
};
