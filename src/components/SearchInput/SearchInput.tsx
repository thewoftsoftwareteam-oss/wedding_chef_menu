import { useId, useRef, type RefObject } from 'react';
import styles from './SearchInput.module.css';

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  placeholder?: string;
  clearLabel?: string;
  inputRef?: RefObject<HTMLInputElement>;
};

export function SearchInput({
  value,
  onChange,
  id,
  label = 'ស្វែងរកតាមឈ្មោះម្ហូប',
  placeholder = 'ស្វែងរកតាមឈ្មោះម្ហូប...',
  clearLabel = 'សម្អាតការស្វែងរក',
  inputRef,
}: SearchInputProps) {
  const generatedId = useId();
  const fallbackRef = useRef<HTMLInputElement>(null);
  const resolvedRef = inputRef ?? fallbackRef;
  const inputId = id ?? generatedId;

  function handleClear() {
    onChange('');
    resolvedRef.current?.focus();
  }

  return (
    <div className={styles.wrapper}>
      <label className={styles.srOnly} htmlFor={inputId}>
        {label}
      </label>
      <div className={styles.field}>
        <svg
          className={styles.icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="20" y1="20" x2="16.2" y2="16.2" />
        </svg>

        <input
          ref={resolvedRef}
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />

        {value.length > 0 ? (
          <button
            type="button"
            className={styles.clearButton}
            onClick={handleClear}
            aria-label={clearLabel}
          >
            <svg
              className={styles.clearIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}
