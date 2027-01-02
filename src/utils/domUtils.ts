// イベントの発生元がテキスト入力欄かどうかを判定する
export const isTextInputTarget = (target: EventTarget | null): boolean =>
  target !== null && "tagName" in target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
