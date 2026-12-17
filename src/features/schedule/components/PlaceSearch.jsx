import { useCallback, useEffect, useRef, useState } from 'react';
import Dropdown from '@/shared/components/Dropdown';
import SearchField from '@/shared/components/SearchField';
import { searchPlaces } from '../api/placeApi.js';
import styles from './PlaceSearch.module.css';

// 외부 회의 장소 검색(DESIGN.md search LG + dropdown-place-search).
// 검색은 돋보기·Enter를 눌렀을 때만 한다(DESIGN.md 검색 공통 규격). 결과 목록은 입력칸 아래 8에 띄우고,
// 장소를 고르거나 바깥을 누르거나 Esc를 누르면 닫는다.
// onSelect(place): 고른 장소({ id, name, address, lat, lng })를 알린다. error: 입력칸 아래 오류 문구
// initialQuery: 처음 입력칸에 넣어 둘 글자(수정 모달에서 이미 정한 장소 이름). 처음 그릴 때만 쓴다.
export default function PlaceSearch({ onSelect, error, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState(null);
  const [searchError, setSearchError] = useState('');
  const containerRef = useRef(null);
  const latestRequestRef = useRef(0);

  const closeSearch = useCallback(() => {
    latestRequestRef.current += 1;
    setResult(null);
    setSearchError('');
  }, []);

  useEffect(() => () => {
    latestRequestRef.current += 1;
  }, []);

  useEffect(() => {
    if (!result) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) closeSearch();
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [result, closeSearch]);

  async function handleSearch(value) {
    const keyword = value.trim();
    const requestId = latestRequestRef.current + 1;
    latestRequestRef.current = requestId;
    setSearchError('');

    if (keyword === '') {
      setResult(null);
      return;
    }

    setResult({ keyword, places: [], loading: true });
    try {
      const places = await searchPlaces(keyword);
      // 입력 변경·닫기·재검색 전에 보낸 요청의 응답은 무시한다.
      if (latestRequestRef.current === requestId) setResult({ keyword, places });
    } catch {
      if (latestRequestRef.current !== requestId) return;
      setResult(null);
      setSearchError('장소를 검색하지 못했습니다. 잠시 후 다시 검색해 주세요.');
    }
  }

  function handleSelect(place) {
    setQuery(place.name);
    closeSearch();
    onSelect(place);
  }

  function handleClear() {
    setQuery('');
    closeSearch();
  }

  return (
    <div ref={containerRef} className={styles.container}>
      <SearchField
        label="장소 검색"
        size="lg"
        placeholder="장소명 또는 주소로 검색"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          closeSearch();
        }}
        onSearch={handleSearch}
        onClear={handleClear}
        error={searchError || error}
      />
      {result && (
        <div className={styles.dropdown}>
          <Dropdown
            type="place"
            caption={result.loading
              ? `'${result.keyword}' 검색 중…`
              : `'${result.keyword}' 검색 결과 ${result.places.length}곳`}
            items={result.places}
            onSelect={handleSelect}
            label="장소 검색 결과"
          />
        </div>
      )}
    </div>
  );
}
