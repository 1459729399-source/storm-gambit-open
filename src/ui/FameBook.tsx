import { useState } from 'react'
import { BookOpen, ChevronLeft, KeyRound } from 'lucide-react'
import { augments } from '../data/rules'
import { edicts } from '../engine/model'
import { Dialog, EdictArt } from './Parts'
import { useMatch } from './state'
import { edictRule } from './RunRules'
import { FameArt, fameCategories, fameGrade, fameGrades } from './FameArt'

const ids = augments.map((_, i) => i).slice(1)

export function FameBook() {
  const { s, close, playing } = useMatch()
  const [selected, show] = useState(playing ? 0 : 9)
  const grade = fameGrade(selected)
  const held = (id: number) => playing && s.buffs.includes(id)
  if (selected)
    return (
      <Dialog
        title="名人卡图鉴"
        en="档案"
        close={close}
        cls="fameAlbum"
        headerAction={
          playing && (
            <button className="ghost" onClick={() => show(0)}>
              <ChevronLeft size={17} />
              返回手册
            </button>
          )
        }
      >
        <div className="albumPages">
          <div>
            <nav aria-label="名人卡品阶">
              {fameGrades.slice(1).map((title, i) => (
                <button
                  key={title}
                  aria-pressed={grade === i + 1}
                  onClick={() => show(ids.find((id) => fameGrade(id) === i + 1)!)}
                >
                  {title}　{ids.filter((id) => fameGrade(id) === i + 1).length}
                </button>
              ))}
            </nav>
            <div className="albumCards">
              {ids
                .filter((id) => fameGrade(id) === grade)
                .map((id) => (
                  <button
                    key={id}
                    onClick={() => show(id)}
                    aria-pressed={id === selected}
                    aria-label={augments[id][0] + (held(id) ? '（本局已收录）' : '')}
                  >
                    {held(id) && <i>已收录</i>}
                    <FameArt id={id} />
                    <span>{augments[id][0]}</span>
                  </button>
                ))}
            </div>
          </div>
          <section className={'albumDetail grade' + grade} aria-live="polite">
            <small>
              {fameGrades[grade]}　/　{String(selected).padStart(2, '0')}　·　{fameCategories[selected]}
            </small>
            <FameArt id={selected} />
            <h3>{augments[selected][0]}</h3>
            <p>{augments[selected][1]}</p>
            {held(selected) && <strong>本局已收录</strong>}
          </section>
        </div>
      </Dialog>
    )
  return (
    <Dialog
      title="领队手册"
      en="档案"
      close={close}
      cls="fameBook"
      headerAction={
        <button className="ghost" onClick={() => show(s.buffs[0] ?? 1)}>
          <BookOpen size={18} />
          名人卡图鉴
        </button>
      }
    >
      <div className="body notebook">
        <h3 className="edictEntry">
          <EdictArt index={s.edict} />
          <KeyRound />
          {edicts[s.edict][0]}
        </h3>
        <p>
          {edicts[s.edict][1]}　{edictRule(s.difficulty)}。银钥 {s.b?.silver ?? s.silver ?? 0} /
          100，未用部分带入下一战。
        </p>
        <hr />
        <h3>名人卡　·　{s.buffs.length} / 3</h3>
        {!s.buffs.length && (
          <p>在 1-4、3-2、4-2 开始备战时各有一次三选一的机会。可在图鉴里预览所有名人卡。</p>
        )}
        {s.buffs.map((id) => (
          <button className="heldFame" key={id} onClick={() => show(id)}>
            <FameArt id={id} />
            <span>
              <strong>{augments[id][0]}</strong>
              <span className={'grade' + fameGrade(id)}>
                {fameGrades[fameGrade(id)]}　/　{fameCategories[id]}
              </span>
              <span className="fameEffect">{augments[id][1]}</span>
            </span>
          </button>
        ))}
      </div>
    </Dialog>
  )
}
