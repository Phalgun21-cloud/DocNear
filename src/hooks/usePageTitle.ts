import { useEffect } from 'react';

/** Sets the browser tab title: "<title> · DocNear". */
export function usePageTitle(title: string | null | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · DocNear` : 'DocNear · Find & book doctors near you';
  }, [title]);
}
