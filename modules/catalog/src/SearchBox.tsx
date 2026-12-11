import { TextField } from '@procura/ui';
import { useEffect, useEffectEvent, useState } from 'react';

const DEBOUNCE_MS = 300;

/**
 * Search input that updates the URL after the visitor pauses typing. When
 * the URL changes from outside (back button, "Clear filters") the box follows.
 */
export function SearchBox({
  value,
  onSearch,
}: {
  value: string;
  onSearch: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  const [synced, setSynced] = useState(value);
  const search = useEffectEvent((next: string) => {
    onSearch(next);
  });

  // Adopt external changes during render (React's "adjust state on prop change" pattern).
  if (value !== synced) {
    setSynced(value);
    setText(value);
  }

  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(() => {
      setSynced(text.trim());
      search(text.trim());
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [text, value]);

  return (
    <TextField
      label="Search catalog"
      hideLabel
      type="search"
      leadingIcon="search"
      placeholder="Search by item, SKU or supplier"
      autoComplete="off"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
      }}
    />
  );
}
