'use client';

import { useFetchSearch } from 'fumadocs-core/search/client';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  TagsList,
  TagsListItem,
} from 'fumadocs-ui/components/dialog/search';
import type { SharedProps } from 'fumadocs-ui/contexts/search';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { isName, names } from '@/lib/frameworks';
import { Mention } from './mention';

/** Searches the docs being read, unless told to search both. */
export default function Search(props: SharedProps) {
  const [, name] = usePathname().split('/');

  return <Dialog key={name} {...props} defaultTag={isName(name) ? name : undefined} />;
}

/** The default dialog of fumadocs, whose tags can only be plain text. */
function Dialog({ defaultTag, ...props }: SharedProps & { defaultTag?: string }) {
  const [tag, setTag] = useState(defaultTag);
  const search = useFetchSearch({ tag });

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList defaultItems={null} />
        <SearchDialogFooter>
          <TagsList tag={tag} onTagChange={setTag} allowClear>
            {names.map((value) => (
              <TagsListItem key={value} value={value}>
                <Mention name={value} />
              </TagsListItem>
            ))}
          </TagsList>
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}
