import { Check, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useController } from 'react-hook-form';

/**
 * Label + the app's own dropdown + error, styled like TextField.
 * Not the browser's <select>: it looks the same on every phone and computer.
 * On phones the list opens as a bottom sheet (easy to reach with a thumb), on
 * larger screens right below the field.
 *
 * Works with React Hook Form through `control` + `name`:
 *
 *   <SelectField control={control} name="floor" label="Floor" valueAsNumber
 *                options={[{ value: 0, label: 'Ground floor' }]} error={errors.floor?.message} />
 *
 * Values are stored as strings (like a normal form field) unless `valueAsNumber`.
 * An option with value '' is the "Choose…" placeholder: shown greyed, not in the list.
 * `onChange(value)` runs after the form value changes.
 */
export function SelectField({
  control,
  name,
  label,
  error,
  hint,
  icon: Icon,
  options,
  valueAsNumber = false,
  onChange,
  disabled = false,
  className = '',
}) {
  const { field } = useController({ control, name });
  const id = useId();
  const listId = `${id}-list`;
  const messageId = `${id}-message`;
  const message = error ?? hint;
  // Where the field is on screen when the list opens (null = closed).
  const [anchorRect, setAnchorRect] = useState(null);
  const open = anchorRect !== null;
  const show = () => setAnchorRect(buttonRef.current.getBoundingClientRect());
  const buttonRef = useRef(null);

  const placeholder = options.find((option) => option.value === '');
  const choices = options.filter((option) => option.value !== '');
  const selected = choices.find((option) => String(option.value) === String(field.value ?? ''));

  const pick = (option) => {
    const value = valueAsNumber ? Number(option.value) : String(option.value);
    field.onChange(value);
    onChange?.(value);
    setAnchorRect(null);
    buttonRef.current?.focus();
  };

  const close = useCallback(() => {
    setAnchorRect(null);
    field.onBlur();
  }, [field]);

  return (
    <div className={className}>
      <label id={`${id}-label`} htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={20}
            strokeWidth={1.8}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
          />
        )}
        <button
          id={id}
          type="button"
          name={name}
          disabled={disabled}
          ref={(node) => {
            buttonRef.current = node;
            field.ref(node); // lets the form focus this field when it has an error
          }}
          onClick={() => (open ? setAnchorRect(null) : show())}
          onKeyDown={(e) => {
            if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault();
              show();
            }
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          className={[
            'block min-h-14 w-full truncate rounded-lg border bg-white pr-12 text-left text-[0.95rem] transition',
            'focus:ring-4 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100',
            Icon ? 'pl-12' : 'pl-4',
            selected ? 'text-slate-900' : 'text-slate-400',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : open
                ? 'border-brand-600 ring-4 ring-brand-100'
                : 'border-slate-300 hover:border-slate-400 focus:border-brand-600 focus:ring-brand-100',
          ].join(' ')}
        >
          {selected?.label ?? placeholder?.label ?? 'Choose…'}
        </button>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </div>
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {message}
        </p>
      )}

      {open && (
        <OptionList
          id={listId}
          labelId={`${id}-label`}
          title={label}
          anchorRef={buttonRef}
          anchorRect={anchorRect}
          options={choices}
          selected={selected}
          onPick={pick}
          onClose={() => {
            close();
            buttonRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}

const PHONE = '(max-width: 639px)';

/** Larger screens: the panel goes under the field, or above it when there is no room below. */
function panelPosition(rect, count) {
  const below = window.innerHeight - rect.bottom - 12;
  const above = rect.top - 12;
  const wanted = Math.min(320, count * 48 + 12);
  const up = below < wanted && above > below;
  return {
    left: rect.left,
    width: rect.width,
    maxHeight: Math.min(320, up ? above : below),
    ...(up ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
  };
}

/** The open list: a bottom sheet on phones, a panel under (or above) the field elsewhere. */
function OptionList({ id, labelId, title, anchorRef, anchorRect, options, selected, onPick, onClose }) {
  const listRef = useRef(null);
  const [active, setActive] = useState(() => Math.max(0, options.indexOf(selected)));
  const [phone] = useState(() => window.matchMedia(PHONE).matches);
  const position = phone ? null : panelPosition(anchorRect, options.length);

  useEffect(() => {
    listRef.current?.focus({ preventScroll: true });
  }, []);

  // Keep the highlighted option in view.
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  // Larger screens: close on a click outside, a scroll of the page or a resize
  // (the field may have moved). Phones close with a tap on the dimmed backdrop.
  useEffect(() => {
    if (phone) return undefined;
    const onPointer = (e) => {
      if (!listRef.current?.contains(e.target) && !anchorRef.current?.contains(e.target)) onClose();
    };
    const onScroll = (e) => {
      if (!listRef.current?.contains(e.target)) onClose();
    };
    document.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onClose);
    };
  }, [anchorRef, onClose, phone]);

  const onKeyDown = (e) => {
    const last = options.length - 1;
    const moves = {
      ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
      ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => options[active] && onPick(options[active]),
      ' ': () => options[active] && onPick(options[active]),
      Escape: onClose,
      Tab: onClose,
    };
    const move = moves[e.key];
    if (!move) return;
    if (e.key !== 'Tab') e.preventDefault();
    // Escape here must not also close a dialog this field sits in.
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    move();
  };

  const list = (
    <ul
      ref={listRef}
      id={id}
      role="listbox"
      aria-labelledby={labelId}
      aria-activedescendant={options[active] ? `${id}-${active}` : undefined}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="overflow-y-auto overscroll-contain p-1.5 focus:outline-none"
      style={phone ? { maxHeight: '60dvh' } : { maxHeight: position?.maxHeight }}
    >
      {options.map((option, index) => {
        const isSelected = option === selected;
        return (
          <li
            key={String(option.value)}
            id={`${id}-${index}`}
            data-index={index}
            role="option"
            aria-selected={isSelected}
            onPointerMove={() => setActive(index)}
            onClick={() => onPick(option)}
            className={[
              'flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg px-3.5 text-[0.95rem] transition-colors',
              index === active ? 'bg-slate-100' : '',
              isSelected ? 'font-bold text-navy-900' : 'text-slate-700',
            ].join(' ')}
          >
            <span>{option.label}</span>
            {isSelected && <Check size={18} className="shrink-0 text-amber-500" aria-hidden="true" />}
          </li>
        );
      })}
    </ul>
  );

  if (phone) {
    return createPortal(
      <div className="fixed inset-0 z-[80] flex items-end">
        <div
          aria-hidden="true"
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/45 motion-safe:animate-fade-in"
        />
        <div className="relative w-full rounded-t-3xl bg-white pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl motion-safe:animate-sheet-up">
          <div aria-hidden="true" className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200" />
          <p className="px-5 pb-2 text-sm font-bold text-slate-500">{title}</p>
          {list}
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      className="fixed z-[80] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl motion-safe:animate-pop-in"
      style={{ left: position.left, width: position.width, top: position.top, bottom: position.bottom }}
    >
      {list}
    </div>,
    document.body,
  );
}
