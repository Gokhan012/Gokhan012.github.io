import styles from "./Layout.module.css";

export const PUBLIC_REPO_WARNING =
  "Bu depo herkese açık. Gizlediğin bir kayıt sitede görünmez ama dosyada okunabilir. Hazır olmayanları taslakta tut.";

export function PublicRepoWarning() {
  return (
    <p className={styles.warningBox} role="note">
      {PUBLIC_REPO_WARNING}
    </p>
  );
}
