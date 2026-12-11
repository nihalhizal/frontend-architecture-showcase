import { useEffect } from 'react';

const APP_NAME = 'Procura';

export function useDocumentTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : `${APP_NAME} Console`;
  }, [title]);
}
