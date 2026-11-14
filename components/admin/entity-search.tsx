"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2Icon, SearchIcon, XIcon } from "lucide-react";
import { cn } from "@/app/lib/utils";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";

interface EntitySearchProps {
  placeholder?: string;
  value?: string;
  paramName?: string;
  className?: string;
}

export function EntitySearch({
  placeholder = "Search...",
  value = "",
  paramName = "q",
  className,
}: EntitySearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchTerm, setSearchTerm] = useState(value);
  const [isPending, startTransition] = useTransition();

  const inputRef = useRef<HTMLInputElement>(null);
  const lastCommittedRef = useRef(value);

  // Sync only when URL value changes externally (e.g. browser back/forward or link navigation),
  // without clobbering newer keystrokes while an earlier debounced navigation resolves.
  useEffect(() => {
    if (value !== lastCommittedRef.current) {
      lastCommittedRef.current = value;
      setSearchTerm(value);
    }
  }, [value]);

  const navigateWithQuery = useCallback(
    (rawTerm: string) => {
      const trimmed = rawTerm.trim();
      if (trimmed === lastCommittedRef.current.trim()) return;

      lastCommittedRef.current = trimmed;
      const params = new URLSearchParams(searchParams.toString());

      if (trimmed) {
        params.set(paramName, trimmed);
      } else {
        params.delete(paramName);
      }

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [paramName, pathname, router, searchParams],
  );

  // Debounce typing updates
  useEffect(() => {
    if (searchTerm.trim() === lastCommittedRef.current.trim()) return;

    const timer = setTimeout(() => {
      navigateWithQuery(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, navigateWithQuery]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigateWithQuery(searchTerm);
  };

  const handleClear = () => {
    setSearchTerm("");
    navigateWithQuery("");
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className={cn("w-full sm:max-w-sm", className)}
    >
      <InputGroup>
        <InputGroupAddon align="inline-start">
          {isPending ? (
            <Loader2Icon
              aria-hidden="true"
              className="animate-spin text-muted-foreground"
            />
          ) : (
            <SearchIcon aria-hidden="true" className="text-muted-foreground" />
          )}
        </InputGroupAddon>

        <InputGroupInput
          ref={inputRef}
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        {searchTerm && (
          <InputGroupAddon align="inline-end">
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="inline-flex items-center justify-center rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          </InputGroupAddon>
        )}
      </InputGroup>
    </form>
  );
}
