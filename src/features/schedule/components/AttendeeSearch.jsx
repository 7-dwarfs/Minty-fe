import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '@/shared/components/Button';
import Dropdown from '@/shared/components/Dropdown';
import SearchField from '@/shared/components/SearchField';
import { getInvitees } from '../api/inviteeApi.js';
import { filterInvitees } from '../utils/inviteeSearch.js';
import styles from './AttendeeSearch.module.css';

// 목록은 화면이 열려 있는 동안 메모리에만 보관하고 입력할 때마다 검색한다.
export default function AttendeeSearch({ selectedIds, isFull, onAdd, onRemove, error }) {
  const [query, setQuery] = useState('');
  const [invitees, setInvitees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    getInvitees()
      .then((members) => { if (active) setInvitees(members); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const closeSearch = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) closeSearch();
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') closeSearch();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, closeSearch]);

  const items = filterInvitees(invitees, query).map((invitee) => ({
    id: invitee.memberId,
    name: invitee.name,
    email: invitee.email,
    avatarSrc: invitee.profileImageUrl ?? undefined,
  }));

  function handleSelect(item) {
    if (selectedIds.includes(item.id)) {
      onRemove(item.id);
      return;
    }
    if (!isFull) onAdd({ id: item.id, name: item.name });
  }

  function handleRetry() {
    setLoadError(false);
    setLoading(true);
    setRetry((value) => value + 1);
  }

  return (
    <div ref={containerRef} className={styles.container} onFocus={(event) => {
      if (event.target.tagName === 'INPUT' && query.trim()) setOpen(true);
    }}>
      <SearchField
        label="참여자 검색"
        size="lg"
        placeholder="참여자를 선택해 주세요"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onClear={() => { setQuery(''); closeSearch(); }}
        error={loadError ? '참여자 목록을 불러오지 못했습니다. 다시 시도해 주세요.' : error}
      />
      {loading && <p role="status">참여자 목록을 불러오는 중입니다.</p>}
      {loadError && <Button type="button" variant="secondary" size="sm" onClick={handleRetry}>다시 시도</Button>}
      {open && query.trim() && !loading && !loadError && (
        <div className={styles.dropdown}>
          <Dropdown
            type="participant"
            caption={`'${query.trim()}' 검색 결과 ${items.length}명`}
            items={items}
            selectedIds={selectedIds}
            onSelect={handleSelect}
            label="참여자 검색 결과"
          />
        </div>
      )}
    </div>
  );
}
