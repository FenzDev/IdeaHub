import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { IdeaCard } from '../components/ui/IdeaCard';
import { Loading } from '../components/ui/Loading';
import { Notice } from '../components/ui/Notice';
import { useCurrentUser } from '../features/auth/hooks';
import { getIdeas } from '../features/ideas/api';
import { ideaCategories } from '../features/ideas/types';
import idea from '/Idea.svg';
import { IdeasFeed } from '@/components/ui/IdeasFeed';

export function FeedPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [page, setPage] = useState(1);
  const { data: user, isLoading: authLoading } = useCurrentUser();
  const feed = useQuery({
    queryKey: ['ideas', 'feed', query, category, sort, page],
    queryFn: () => getIdeas({ q: query, category, sort, page }),
  });

  return (
    <>
      <IdeasFeed />
    </>
  );
}
