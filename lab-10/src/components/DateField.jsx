import { useEffect, useId, useRef, useState } from "react";
import Calendar from "./Calendar.jsx";

export default function DateField({ value, onChange, invalid = false }) {
  const id = useId();
  const trigger = useRef(null);
  const popup = useRef(null);
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(0);
  const text = value
    ? new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(value + "T00:00:00Z"))
    : "Выберите дату";

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  useEffect(() => {
    const element = popup.current;
    if (!open) {
      if (element.matches(":popover-open")) element.hidePopover();
      return;
    }
    function position() {
      const rect = trigger.current.getBoundingClientRect();
      const width = Math.min(292, window.innerWidth - 24);
      element.style.width = `${width}px`;
      element.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
      const height = element.offsetHeight;
      const top =
        rect.bottom + height + 6 <= window.innerHeight - 12
          ? rect.bottom + 6
          : Math.max(12, rect.top - height - 6);
      element.style.top = `${top}px`;
    }
    element.showPopover();
    position();
    element
      .querySelector(".selected, .today, .days button:not(.outside)")
      ?.focus();
    const toggle = (event) => {
      if (event.newState === "closed") setOpen(false);
    };
    element.addEventListener("toggle", toggle);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      element.removeEventListener("toggle", toggle);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      if (element.matches(":popover-open")) element.hidePopover();
    };
  }, [open, opening]);

  return (
    <div className="date-field">
      <label id={`${id}-label`} htmlFor={`${id}-trigger`}>
        Дата
      </label>
      <input type="hidden" name="date" value={value} />
      <button
        ref={trigger}
        id={`${id}-trigger`}
        type="button"
        className="date-trigger"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-invalid={invalid || undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-popup`}
        onClick={() => {
          setOpening((previous) => previous + 1);
          setOpen((previous) => !previous);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M8 2v4M16 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
        </svg>
        <span id={`${id}-value`} className={!value ? "placeholder" : undefined}>
          {text}
        </span>
      </button>
      <div
        id={`${id}-popup`}
        ref={popup}
        className="date-popup"
        popover="auto"
        role="dialog"
        aria-label="Дата мероприятия"
      >
        <Calendar
          key={opening}
          selected={value}
          picker
          onClose={close}
          onSelect={(date) => {
            onChange(date);
            close();
          }}
        />
      </div>
    </div>
  );
}
