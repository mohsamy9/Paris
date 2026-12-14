import { useEffect, useState } from "react";

export type Theme = "dark" | "light";

// L'ancienne clé "samyinparis-theme" enregistrait le sombre sans que personne l'ait choisi :
// celle-ci n'est écrite que par le bouton. Le thème clair est le thème par défaut.
const KEY = "samyinparis-theme-choisi";

/** Thème clair par défaut ; le choix fait avec le bouton est mémorisé sur l'appareil. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem(KEY) === "dark" ? "dark" : "light"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#07071a" : "#ffffff");
  }, [theme]);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(KEY, next);
    setTheme(next);
  };
  return [theme, toggle];
}
