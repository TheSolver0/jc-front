import { createContext, useCallback, useContext } from "react";
import { englishUI } from "./english-ui";
export type Language = "fr" | "en";
export const LanguageContext = createContext<Language>("fr");
export function translate(language: Language, text: string) {
  if (language === "fr") return text;
  if (Object.hasOwn(englishUI, text)) return englishUI[text];
  const trimmed = text.trim();
  return Object.hasOwn(englishUI, trimmed)
    ? text.replace(trimmed, englishUI[trimmed])
    : text;
}
export function useText() {
  const language = useContext(LanguageContext);
  return useCallback((text: string) => translate(language, text), [language]);
}
export function useLanguage() {
  return useContext(LanguageContext);
}
