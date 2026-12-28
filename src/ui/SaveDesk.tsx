import { useState } from 'react'
import { Archive, Clock3, Save, RotateCcw, Play, Bookmark } from 'lucide-react'
import { manualSlots, readPoint, type SavePoint } from '../engine/saves'
import { rankName } from '../engine/difficulty'
import { stage, districts, front, face, heroes, type Game } from '../engine/model'
import { Action, Dialog } from './Parts'
import { useMatch } from './state'

const phases = { prep: '备战', fight: '战斗', reward: '战后结算', draft: '选秀', won: '通关', lost: '已结束' }
const pad = (n: number) => String(n).padStart(2, '0')
function stamp(at: number) {
  const t = new Date(at)
  return (
    [t.getFullYear(), pad(t.getMonth() + 1), pad(t.getDate())].join('.') +
    '  ' +
    pad(t.getHours()) +
    ':' +
    pad(t.getMinutes()) +
    ':' +
    pad(t.getSeconds())
  )
}
function Summary({ g }: { g: Game }) {
  const phase =
    g.discoveries?.length && g.phase === 'prep'
      ? '碰牌待选 ×' + g.discoveries.length
      : g.phase === 'fight'
        ? '第 ' + g.b!.turn + ' 回合'
        : phases[g.phase]
  return (
    <div className="saveSummary">
      <strong>
        {rankName(g)}　{stage(g.wave)}　{g.eyeOrigin ? '风眼挑战' : districts(g.wave)}
      </strong>
      <small>
        {phase}　·　理智 {g.sanity}　·　金币 {g.gold}
      </small>
    </div>
  )
}
export function SaveDesk() {
  const { s, close, open, playing, hasSave, detail, panel, savedToDisk, saveToSlot, loadSlot } = useMatch()
  const [feedback, say] = useState('')
  const slot = Number(detail)
  const saving = panel === 'saveConfirm'
  const current = playing || hasSave
  const lookup = (i: number): SavePoint =>
    i === 0 ? (current ? { status: 'ready', game: s, at: 0 } : { status: 'empty' }) : readPoint(i)
  const save = (i: number, overwrite: boolean) => {
    if (!saveToSlot(i, overwrite)) {
      say('未能保存。请检查本机存储空间，原存档仍会保留。')
      return
    }
    say('已保存至存档 ' + pad(i))
    if (overwrite) open('files')
  }
  if (panel === 'saveConfirm' || panel === 'loadConfirm') {
    const point = lookup(slot)
    return (
      <Dialog
        title={saving ? '确认覆盖存档' : '确认读取存档'}
        en="Archive"
        cls="confirm manualConfirm"
        close={close}
      >
        <div className="body">
          <p>
            {saving
              ? '将用当前进度覆盖存档 ' + pad(slot) + '，原有进度将被替换。'
              : '读取后将替换当前自动进度。手动存档不变。'}
          </p>
          {point.status === 'ready' && <Summary g={point.game} />}
          <div className="actions">
            <button className="ghost" onClick={close}>
              取消
            </button>
            <Action
              onClick={() => {
                if (saving) save(slot, true)
                else if (!loadSlot(slot)) say('无法读取该存档，当前进度未改变。')
              }}
            >
              {saving ? '确认覆盖' : '确认读取'}
            </Action>
          </div>
          {feedback.startsWith('未能') || feedback.startsWith('无法') ? <p role="alert">{feedback}</p> : null}
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog title={playing ? '存档与读档' : '读取存档'} en="Archive" close={close} cls="saveDesk">
      <div className="body">
        {[0, ...manualSlots].map((i) => {
          const point = lookup(i)
          const g = point.status === 'ready' ? point.game : undefined
          return (
            <div key={i} className="saveRow" data-save-slot={i}>
              <div className="saveName">
                <strong>
                  {i ? <Bookmark size={19} /> : <Clock3 size={19} />}
                  {i ? '存档 ' + pad(i) : '自动进度'}
                </strong>
                <time>
                  {i
                    ? point.status === 'ready'
                      ? stamp(point.at)
                      : '手动保存'
                    : savedToDisk
                      ? '最近一次操作'
                      : current
                        ? '仅本次运行'
                        : '自动保存'}
                </time>
              </div>
              {g ? (
                <Summary g={g} />
              ) : (
                <div className="saveSummary blank">
                  {point.status === 'damaged'
                    ? '存档损坏'
                    : point.status === 'unavailable'
                      ? '存储不可用'
                      : i
                        ? '空存档'
                        : '暂无进度'}
                </div>
              )}
              <div className="saveFaces">
                {g && front(g).map((u) => <img key={u.uid} src={face(u.id)} alt={heroes[u.id].name} />)}
              </div>
              <div className="saveButtons">
                {playing && i > 0 && (
                  <button
                    className="ghost"
                    disabled={point.status === 'unavailable'}
                    onClick={() => (point.status === 'empty' ? save(i, false) : open('saveConfirm', i))}
                  >
                    <Save size={17} />
                    {point.status === 'empty' ? '保存' : '覆盖'}
                  </button>
                )}
                {g && (
                  <button className="ghost" onClick={() => (i ? open('loadConfirm', i) : loadSlot(0))}>
                    {i ? <RotateCcw size={17} /> : <Play size={17} />}
                    {i ? '读取' : '继续'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
        <div className="saveNote" role="status">
          <Archive size={18} />
          {feedback ||
            (playing
              ? '手动存档会保留当前手牌、商店、奖励和随机进度。'
              : '在弈局中按 Esc，选择「存档与读档」即可保存。')}
        </div>
      </div>
    </Dialog>
  )
}
