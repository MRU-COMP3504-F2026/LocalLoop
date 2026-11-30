"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Input } from "@/components/ui/input";
import { searchAddresses, type AddressSuggestion } from "@/lib/geocodeAddress";

const fieldClass = "h-12 rounded-2xl bg-loop-cream px-4 text-base";

export default function LocationField({
    value,
    onChange,
}: {
    value: string;
    onChange: (location: string) => void;
}) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
    const [searching, setSearching] = useState(false);
    const [settledQuery, setSettledQuery] = useState("");
    const [searchError, setSearchError] = useState<string | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const skipFocus = useRef(false);

    const trimmed = value.trim();
    const canSearch = trimmed.length >= 3;

    useEffect(() => {
        if (!open || !canSearch) {
            setSuggestions([]);
            setSearching(false);
            setSettledQuery("");
            return undefined;
        }

        const controller = new AbortController();
        setSuggestions([]);
        setSettledQuery("");
        const timer = window.setTimeout(() => {
            setSearching(true);
            searchAddresses(trimmed, controller.signal)
                .then((results) => {
                    setSuggestions(results);
                    setSettledQuery(trimmed);
                    setSearchError(null);
                    setActiveIndex(0);
                })
                .catch((lookupError: unknown) => {
                    if (lookupError instanceof DOMException && lookupError.name === "AbortError") return;
                    setSuggestions([]);
                    setSearchError(lookupError instanceof Error ? lookupError.message : "Address lookup is unavailable right now.");
                })
                .finally(() => {
                    if (!controller.signal.aborted) setSearching(false);
                });
        }, 300);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
            setSearching(false);
        };
    }, [canSearch, open, trimmed]);

    function choose(place: AddressSuggestion) {
        skipFocus.current = true;
        onChange(place.label);
        setSuggestions([]);
        setOpen(false);
    }

    function pressChoice(event: MouseEvent, place: AddressSuggestion) {
        event.preventDefault();
        choose(place);
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (!open || suggestions.length === 0) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => (index + 1) % suggestions.length);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
        } else if (event.key === "Escape") {
            setOpen(false);
        } else if (event.key === "Enter") {
            event.preventDefault();
            const place = suggestions[activeIndex];
            if (place) choose(place);
        }
    }

    const showList = open && canSearch;

    return (
        <div className="relative">
            <Input
                id="location"
                role="combobox"
                aria-expanded={showList}
                aria-controls={listId}
                aria-autocomplete="list"
                value={value}
                autoComplete="off"
                required
                onChange={(event) => {
                    onChange(event.target.value);
                    setOpen(true);
                    setActiveIndex(0);
                }}
                onFocus={() => {
                    if (skipFocus.current) {
                        skipFocus.current = false;
                        return;
                    }
                    setOpen(true);
                }}
                onBlur={() => setOpen(false)}
                onKeyDown={onKeyDown}
                className={fieldClass}
            />

            {showList ? (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label="Address suggestions"
                    className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-loop-border bg-white shadow-sm"
                >
                    {searching ? <li className="px-4 py-3 text-sm text-loop-green">Searching places…</li> : null}

                    {suggestions.map((place, index) => (
                        <li key={`${place.latitude}-${place.longitude}-${place.label}`} role="presentation">
                            <button
                                type="button"
                                role="option"
                                aria-selected={activeIndex === index}
                                onMouseDown={(event) => pressChoice(event, place)}
                                className={`flex min-h-11 w-full items-center px-4 py-3 text-left ${
                                    activeIndex === index ? "bg-loop-sage" : "hover:bg-loop-cream"
                                }`}
                            >
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold">{place.title}</span>
                                    {place.subtitle ? (
                                        <span className="block truncate text-xs text-loop-green">{place.subtitle}</span>
                                    ) : null}
                                </span>
                            </button>
                        </li>
                    ))}

                    {!searching && settledQuery === trimmed && suggestions.length === 0 && !searchError ? (
                        <li className="px-4 py-3 text-sm text-loop-green">No matching places</li>
                    ) : null}
                    {searchError ? <li className="px-4 py-3 text-sm text-red-700">{searchError}</li> : null}
                </ul>
            ) : null}
        </div>
    );
}
