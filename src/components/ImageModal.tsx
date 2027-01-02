import { useState, useRef, useEffect, useCallback, useMemo, useLayoutEffect } from "react";
import { generateDeckUrls } from "../constants";
import type { ModalState, ModalActions, AppActions, DeckData, DeckNameSummaryItem } from "../types";
import { aggregateDeckNames } from "../utils/deckUtils";
import { isTextInputTarget } from "../utils/domUtils";

type EditableFieldName = "playerName" | "deckName";

interface ImageModalProps {
  // モーダル状態
  modalState: ModalState;
  modalActions: ModalActions;
  onUpdateDeck: AppActions["updateDeck"];

  // ナビゲーション制御
  hasMultipleDecks: boolean;
  totalDecks: number;

  // デッキ名候補用
  deckList: Array<DeckData>;
}

// --- Sub-components ---

interface EditableModalFieldProps {
  field: EditableFieldName;
  value: string | undefined;
  placeholder: string;
  textClass: string;
  containerClass: string;
  isEditing: boolean;
  editValue: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  suggestions: Array<DeckNameSummaryItem>;
  selectedSuggestionIndex: number;
  suggestionListRef: React.RefObject<HTMLUListElement | null>;
  onStartEditing: () => void;
  onChange: (v: string) => void;
  onBlur: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSuggestionSelect: (name: string) => void;
}

const EditableModalField = ({
  field,
  value,
  placeholder,
  textClass,
  containerClass,
  isEditing,
  editValue,
  inputRef,
  suggestions,
  selectedSuggestionIndex,
  suggestionListRef,
  onStartEditing,
  onChange,
  onBlur,
  onKeyDown,
  onSuggestionSelect,
}: EditableModalFieldProps) => {
  if (isEditing) {
    return (
      <div className={`${containerClass} relative`}>
        <input
          ref={inputRef}
          type="text"
          aria-label={placeholder}
          value={editValue}
          onChange={e => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={`${textClass} bg-white/20 border border-white/40 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-blue-300 text-white placeholder-gray-400 w-64 max-w-full`}
        />
        {field === "deckName" && suggestions.length > 0 && (
          <ul
            ref={suggestionListRef}
            className="absolute left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded shadow-lg z-20 max-h-40 overflow-y-auto"
          >
            {suggestions.map((item, i) => (
              <li key={item.deckName}>
                <button
                  type="button"
                  className={`w-full text-left px-3 py-1.5 text-sm cursor-pointer flex justify-between items-center ${
                    i === selectedSuggestionIndex ? "bg-blue-600 text-white" : "text-gray-200 hover:bg-gray-700"
                  }`}
                  onMouseDown={e => {
                    e.preventDefault();
                    onSuggestionSelect(item.deckName);
                  }}
                >
                  <span>{item.deckName}</span>
                  <span className="text-xs text-gray-400 ml-2">{item.count}件</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (value) {
    return (
      <button
        type="button"
        className={`${containerClass} cursor-pointer hover:bg-white/10 rounded px-2 py-0.5 transition-colors text-left`}
        onClick={onStartEditing}
        title="クリックして編集"
      >
        <span className={textClass}>{value}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`${containerClass} cursor-pointer hover:bg-white/10 rounded px-2 py-0.5 transition-colors text-left`}
      onClick={onStartEditing}
    >
      <span className={`${textClass} text-gray-400 italic`}>{placeholder}</span>
    </button>
  );
};

// --- Info panel sub-component ---

interface ModalInfoPanelProps {
  deckCode: string;
  playerName: string | undefined;
  deckName: string | undefined;
  index: number;
  hasMultipleDecks: boolean;
  totalDecks: number;
  editingField: EditableFieldName | null;
  editValue: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  suggestions: Array<DeckNameSummaryItem>;
  selectedSuggestionIndex: number;
  suggestionListRef: React.RefObject<HTMLUListElement | null>;
  onStartEditing: (field: EditableFieldName) => void;
  onChange: (v: string) => void;
  onBlur: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSuggestionSelect: (name: string) => void;
}

const ModalInfoPanel = ({
  deckCode,
  playerName,
  deckName,
  index,
  hasMultipleDecks,
  totalDecks,
  editingField,
  editValue,
  inputRef,
  suggestions,
  selectedSuggestionIndex,
  suggestionListRef,
  onStartEditing,
  onChange,
  onBlur,
  onKeyDown,
  onSuggestionSelect,
}: ModalInfoPanelProps) => (
  <div className="bg-gray-900 text-white p-4 rounded-b-lg shrink-0">
    <div className="text-center">
      {hasMultipleDecks && (
        <div className="text-xs text-gray-300 mb-2">
          {index + 1} / {totalDecks}
        </div>
      )}
      <EditableModalField
        field="playerName"
        value={playerName}
        placeholder="プレイヤー名を追加"
        textClass="text-lg font-semibold"
        containerClass="mb-1"
        isEditing={editingField === "playerName"}
        editValue={editValue}
        inputRef={inputRef}
        suggestions={suggestions}
        selectedSuggestionIndex={selectedSuggestionIndex}
        suggestionListRef={suggestionListRef}
        onStartEditing={() => onStartEditing("playerName")}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        onSuggestionSelect={onSuggestionSelect}
      />
      <EditableModalField
        field="deckName"
        value={deckName}
        placeholder="デッキ名を追加"
        textClass="text-sm text-gray-200"
        containerClass="mb-1"
        isEditing={editingField === "deckName"}
        editValue={editValue}
        inputRef={inputRef}
        suggestions={suggestions}
        selectedSuggestionIndex={selectedSuggestionIndex}
        suggestionListRef={suggestionListRef}
        onStartEditing={() => onStartEditing("deckName")}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        onSuggestionSelect={onSuggestionSelect}
      />
      <div className="text-sm">
        デッキコード:{" "}
        <a
          href={generateDeckUrls(deckCode).confirm}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-blue-300 hover:text-blue-100 hover:underline"
        >
          {deckCode}
        </a>
      </div>
      {hasMultipleDecks && (
        <div className="text-xs text-gray-400 mt-2">↑↓ または ←→ で画像切替、Enter でデッキ名編集、ESC で閉じる</div>
      )}
    </div>
  </div>
);

// --- Main component ---

export const ImageModal = ({
  modalState,
  modalActions,
  onUpdateDeck,
  hasMultipleDecks,
  totalDecks,
  deckList,
}: ImageModalProps) => {
  const [imageError, setImageError] = useState(false);
  const [editingField, setEditingField] = useState<EditableFieldName | null>(null);
  const [editValue, setEditValue] = useState("");
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionListRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [prevDeckId, setPrevDeckId] = useState<string | undefined>(undefined);
  const currentDeckId = modalState.enlargedImage?.deckId;
  if (currentDeckId !== prevDeckId) {
    setPrevDeckId(currentDeckId);
    if (editingField !== null) {
      setEditingField(null);
    }
  }

  useEffect(() => {
    if (editingField && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editingField]);

  // 候補選択時にスクロール追従
  useEffect(() => {
    if (selectedSuggestionIndex >= 0 && suggestionListRef.current) {
      const item = suggestionListRef.current.children.item(selectedSuggestionIndex);
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedSuggestionIndex]);

  // dialog の showModal / close 制御
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (modalState.enlargedImage) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [modalState.enlargedImage]);

  const handleImageError = useCallback(() => {
    setImageError(true);
  }, []);

  const handlePrevClick = useCallback(() => {
    modalActions.navigateModal("prev");
    setImageError(false);
  }, [modalActions]);

  const handleNextClick = useCallback(() => {
    modalActions.navigateModal("next");
    setImageError(false);
  }, [modalActions]);

  const startEditing = useCallback(
    (field: EditableFieldName) => {
      if (!modalState.enlargedImage) {
        return;
      }
      setEditingField(field);
      setEditValue(modalState.enlargedImage[field] || "");
    },
    [modalState.enlargedImage]
  );

  // デッキ名の入力候補（件数降順）
  const suggestions = useMemo(() => {
    if (editingField !== "deckName" || deckList.length === 0) {
      return [];
    }
    const trimmed = editValue.trim().toLowerCase();
    return aggregateDeckNames(deckList)
      .filter(item => {
        if (item.deckName === "未設定") {
          return false;
        }
        return trimmed === "" || item.deckName.toLowerCase().includes(trimmed);
      })
      .slice(0, 10);
  }, [editingField, editValue, deckList]);

  // Enterキーでデッキ名編集を開始
  useEffect(() => {
    const handleEnterKey = (e: KeyboardEvent) => {
      if (!modalState.enlargedImage) {
        return;
      }
      if (isTextInputTarget(e.target)) {
        return;
      }
      if (e.key === "Enter") {
        startEditing("deckName");
      }
    };
    document.addEventListener("keydown", handleEnterKey);
    return () => document.removeEventListener("keydown", handleEnterKey);
  }, [modalState.enlargedImage, startEditing]);

  const saveEdit = useCallback(() => {
    if (editingField && modalState.enlargedImage) {
      const trimmed = editValue.trim();
      onUpdateDeck(modalState.enlargedImage.deckId, {
        [editingField]: trimmed || undefined,
      });
      modalActions.updateModalImage({ [editingField]: trimmed || undefined });
      setEditingField(null);
    }
  }, [editingField, editValue, modalState.enlargedImage, onUpdateDeck, modalActions]);

  const cancelEdit = useCallback(() => {
    setEditingField(null);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (editingField === "deckName" && suggestions.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedSuggestionIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : 0));
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedSuggestionIndex(prev => (prev > 0 ? prev - 1 : suggestions.length - 1));
          return;
        }
        if (e.key === "Enter" && selectedSuggestionIndex >= 0) {
          e.preventDefault();
          setEditValue(suggestions[selectedSuggestionIndex].deckName);
          setSelectedSuggestionIndex(-1);
          return;
        }
      }
      if (e.key === "Enter") {
        saveEdit();
      } else if (e.key === "Escape") {
        cancelEdit();
      }
    },
    [saveEdit, cancelEdit, editingField, suggestions, selectedSuggestionIndex]
  );

  const handleEditValueChange = useCallback((v: string) => {
    setEditValue(v);
    setSelectedSuggestionIndex(-1);
  }, []);

  const handleSuggestionSelect = useCallback((name: string) => {
    setEditValue(name);
    setSelectedSuggestionIndex(-1);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="デッキ詳細"
      className="fixed inset-0 m-0 max-w-none max-h-none w-full h-full bg-black/75 z-50 overflow-auto"
      onClose={modalActions.closeModal}
    >
      {modalState.enlargedImage && (
        <>
          <button
            type="button"
            className="fixed inset-0 w-full h-full cursor-default"
            onClick={modalActions.closeModal}
            aria-label="モーダルを閉じる"
            tabIndex={-1}
          />
          <div className="flex items-center justify-center min-h-full p-4">
            <div className="relative flex flex-col max-w-4xl max-h-full z-10">
              {/* 閉じるボタン */}
              <button
                type="button"
                onClick={modalActions.closeModal}
                className="absolute top-2 right-2 bg-white hover:bg-gray-100 text-gray-800 rounded-full p-2 shadow-lg transition-colors z-10"
                aria-label="閉じる"
                title="閉じる (ESC)"
              >
                <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* 前の画像ボタン */}
              {hasMultipleDecks && (
                <button
                  type="button"
                  onClick={handlePrevClick}
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white hover:bg-gray-100 text-gray-800 rounded-full p-2 shadow-lg transition-colors z-10"
                  aria-label="前の画像"
                  title="前の画像 (↑ / ←)"
                >
                  <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              )}

              {/* 次の画像ボタン */}
              {hasMultipleDecks && (
                <button
                  type="button"
                  onClick={handleNextClick}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white hover:bg-gray-100 text-gray-800 rounded-full p-2 shadow-lg transition-colors z-10"
                  aria-label="次の画像"
                  title="次の画像 (↓ / →)"
                >
                  <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}

              {/* 画像表示 */}
              {!imageError ? (
                <img
                  src={modalState.enlargedImage.url}
                  alt={`デッキコード: ${modalState.enlargedImage.deckCode}`}
                  className="max-w-full object-contain rounded-t-lg shadow-2xl min-h-0 shrink"
                  onError={handleImageError}
                />
              ) : (
                <div className="p-8 bg-gray-200 text-center text-gray-600 rounded-t-lg" style={{ minHeight: "300px" }}>
                  <div className="flex items-center justify-center h-full">
                    <div>
                      <svg
                        className="mx-auto size-16 text-gray-400 mb-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <p className="text-lg">画像を読み込めませんでした</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 情報表示エリア */}
              <ModalInfoPanel
                deckCode={modalState.enlargedImage.deckCode}
                playerName={modalState.enlargedImage.playerName}
                deckName={modalState.enlargedImage.deckName}
                index={modalState.enlargedImage.index}
                hasMultipleDecks={hasMultipleDecks}
                totalDecks={totalDecks}
                editingField={editingField}
                editValue={editValue}
                inputRef={inputRef}
                suggestions={suggestions}
                selectedSuggestionIndex={selectedSuggestionIndex}
                suggestionListRef={suggestionListRef}
                onStartEditing={startEditing}
                onChange={handleEditValueChange}
                onBlur={saveEdit}
                onKeyDown={handleKeyDown}
                onSuggestionSelect={handleSuggestionSelect}
              />
            </div>
          </div>
        </>
      )}
    </dialog>
  );
};
