"use client";

import { FormEvent, useRef, useState } from "react";

const POKEMON_TYPES = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
];

const POLL_INTERVAL_MS = 1_000;
const POLL_TIMEOUT_MS = 90_000;
const MAX_PROMPT_LENGTH = 75;

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [type1, setType1] = useState("electric");
  const [type2, setType2] = useState("fairy");
  const [isLoading, setIsLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError("어떤 포켓몬을 만들지 설명해 주세요!");
      return;
    }

    // 이전 폴링이 있으면 중단
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setIsLoading(true);
    setImageUrl(null);

    try {
      // 1. 생성 요청 → document ID 수령
      const params = new URLSearchParams({
        prompt: trimmedPrompt,
        type1,
        type2,
      });

      const createRes = await fetch(`/api/text2img?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      if (!createRes.ok) {
        const body = await createRes.json().catch(() => null);
        throw new Error(body?.error || `요청 실패 (${createRes.status})`);
      }

      const { data } = await createRes.json();
      const docId: string = data._id;

      // 2. 폴링 (1초 간격, 최대 90초)
      const deadline = Date.now() + POLL_TIMEOUT_MS;

      while (Date.now() < deadline) {
        if (controller.signal.aborted) return;

        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));

        const pollRes = await fetch(`/api/text2img/${docId}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!pollRes.ok) continue;

        const result = await pollRes.json();

        if (result.done && result.imgUrl) {
          setImageUrl(result.imgUrl);
          return;
        }
      }

      throw new Error("이미지 생성 시간이 초과되었습니다 (90초).");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      const message =
        err instanceof Error
          ? err.message
          : "이미지를 생성하는 중 알 수 없는 오류가 발생했습니다.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="pokemon-world">
      <main className="pokedex-shell">
        <section className="pokedex-left">
          <div className="lens-row">
            <span className="main-lens" />
            <span className="dot dot-red" />
            <span className="dot dot-yellow" />
            <span className="dot dot-green" />
          </div>

          <h1 className="title">CUKEMON</h1>
          <p className="subtitle">
            나만의 포켓몬을 상상하고, AI가 그려줍니다 ✨
          </p>

          <form className="generator-form" onSubmit={onSubmit}>
            <label className="field">
              <span className="field-header">
                <span>어떤 포켓몬을 만들까요?</span>
                <span
                  className={`char-count ${prompt.length > MAX_PROMPT_LENGTH ? "over" : ""}`}
                >
                  {prompt.length}/{MAX_PROMPT_LENGTH}
                </span>
              </span>
              <textarea
                name="prompt"
                value={prompt}
                onChange={(e) => {
                  if (e.target.value.length <= MAX_PROMPT_LENGTH) {
                    setPrompt(e.target.value);
                  }
                }}
                className="text-input prompt-input"
                placeholder="예: 귀여운 전기 타입 포켓몬, 불꽃을 뿜는 드래곤 포켓몬"
                rows={3}
                maxLength={MAX_PROMPT_LENGTH}
                required
              />
            </label>

            <div className="type-grid">
              <label className="field">
                <span>첫 번째 속성</span>
                <select
                  name="type1"
                  value={type1}
                  onChange={(event) => setType1(event.target.value)}
                  className="text-input select-input"
                  required
                >
                  {POKEMON_TYPES.map((pokemonType) => (
                    <option key={pokemonType} value={pokemonType}>
                      {pokemonType.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>두 번째 속성</span>
                <select
                  name="type2"
                  value={type2}
                  onChange={(event) => setType2(event.target.value)}
                  className="text-input select-input"
                  required
                >
                  {POKEMON_TYPES.map((pokemonType) => (
                    <option key={pokemonType} value={pokemonType}>
                      {pokemonType.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="generate-button"
              disabled={isLoading}
            >
              {isLoading ? "생성 중..." : "✦ 포켓몬 만들기"}
            </button>
          </form>
        </section>

        <section className="pokedex-right">
          <div className="screen">
            {isLoading && (
              <div className="loading-container">
                <div className="pokeball-spinner" />
                <p className="screen-status">AI가 포켓몬을 그리고 있어요...</p>
              </div>
            )}

            {!isLoading && imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt="생성된 포켓몬 이미지"
                className="generated-image"
              />
            )}

            {!isLoading && !imageUrl && !error && (
              <div className="screen-placeholder-wrap">
                <span className="placeholder-icon">🎨</span>
                <p className="screen-placeholder">
                  위에서 설명을 입력하고
                  <br />
                  포켓몬 만들기를 눌러보세요!
                </p>
              </div>
            )}
          </div>

          {error && <p className="error-text">⚠ {error}</p>}
        </section>
      </main>
    </div>
  );
}
