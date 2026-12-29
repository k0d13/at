'use client';

import SearchDialog, {
  type DefaultSearchDialogProps,
} from 'fumadocs-ui/components/dialog/search-default';
import { usePathname } from 'next/navigation';
import { frameworks, isName, names } from '@/lib/frameworks';

/** Searches the docs being read, unless told to search both. */
export default function Search(props: DefaultSearchDialogProps) {
  const [, name] = usePathname().split('/');

  return (
    <SearchDialog
      key={name}
      {...props}
      tags={names.map((value) => ({ value, name: frameworks[value].title }))}
      defaultTag={isName(name) ? name : undefined}
      allowClear
    />
  );
}
