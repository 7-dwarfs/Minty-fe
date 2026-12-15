import { useEffect, useRef, useState } from 'react';
import Dropdown from '@/shared/components/Dropdown';
import SearchField from '@/shared/components/SearchField';
import { searchPlaces } from '../api/placeApi.js';
import styles from './PlaceSearch.module.css';

// 외부 회의 장소 검색(DESIGN.md search LG + dropdown-place-search).
// 검색은 돋보기·Enter를 눌렀을 때만 한다(DESIGN.md 검색 공통 규격). 결과 목록은 입력칸 아래 8에 띄우고,
// 장소를 고르거나 바깥을 누르거나 Esc를 누르면 닫는다.
// onSelect(place): 고른 장소({ id, name, category, address })를 알린다. error: 입력칸 아래 오류 문구
export default function PlaceSearch({ onSelect, error }) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const containerRef = useRef(null);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    if (!result) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setResult(null);
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setResult(null);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [result]);

  async function handleSearch(value) {
    const keyword = value.trim();
    const requestId = latestRequestRef.current + 1;
    latestRequestRef.current = requestId;

    if (keyword === '') {
      setResult(null);
      return;
    }

    const places = await searchPlaces(keyword);
    // 앞선 검색의 응답이 늦게 와서 최근 결과를 덮지 않게 한다.
    if (latestRequestRef.current === requestId) setResult({ keyword, places });
  }

  function handleSelect(place) {
    setQuery(place.name);
    setResult(null);
    onSelect(place);
  }

  function handleClear() {
    setQuery('');
    setResult(null);
  }

  return (
    <div ref={containerRef} className={styles.container}>
      <SearchField
        label="장소 검색"
        size="lg"
        placeholder="장소명 또는 주소로 검색"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onSearch={handleSearch}
        onClear={handleClear}
        error={error}
      />
      {result && (
        <div className={styles.dropdown}>
          <Dropdown
            type="place"
            caption={`'${result.keyword}' 검색 결과 ${result.places.length}곳`}
            items={result.places}
            onSelect={handleSelect}
            label="장소 검색 결과"
          />
        </div>
      )}
    </div>
  );
}
