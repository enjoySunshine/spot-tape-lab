import assert from "node:assert";
import {it} from "vitest";
import {path, pathRound} from "../src/index.js";

// 台板：左沿 x=2、上沿 y=3、宽 8、高 5。
// 这张单子只收 h/v 这一条，不收把四个角用 L 串起来的那一串。
it("台板 rect(2,3,8,5) 写成 M2,3h8v5h-8Z（h/v/Z，无 L）", () => {
  const p = path();
  p.rect(2, 3, 8, 5);
  assert.strictEqual(p + "", "M2,3h8v5h-8Z");
  assert.match(p + "", /[hvZ]/);
  assert.doesNotMatch(p + "", /L/);
  // 取整后仍是同一条（本来就是整数）
  const p3 = pathRound(3);
  p3.rect(2, 3, 8, 5);
  assert.strictEqual(p3 + "", "M2,3h8v5h-8Z");
});

it("台板的四条边：右沿 2+8=10、下沿 3+5=8，面积 8*5=40", () => {
  const x = 2, y = 3, w = 8, h = 5;
  assert.strictEqual(x + w, 10);
  assert.strictEqual(y + h, 8);
  assert.strictEqual(w * h, 40);
  // 四个角：(2,3) (10,3) (10,8) (2,8) —— 只用于核对，不写进路径
  const corners = [[2, 3], [10, 3], [10, 8], [2, 8]];
  assert.deepStrictEqual(corners, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
});

// 半圆灯：圆心 (20,6)、半径 4，从角 0 画到半圈。
it("正向半圆（sweep=1）不取整：终点竖坐标是 6.000000000000001", () => {
  const p = path();
  p.arc(20, 6, 4, 0, Math.PI, false);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,1,16,6.000000000000001");
  // 起点横 24 = 20+4，对面点横 16 = 20-4，(24-16)/2 = 半径 4
  assert.strictEqual(20 + 4, 24);
  assert.strictEqual(20 - 4, 16);
  assert.strictEqual((24 - 16) / 2, 4);
});

it("正向半圆取三位小数：M24,6A4,4,0,1,1,16,6（长尾巴收成 6）", () => {
  const p = pathRound(3);
  p.arc(20, 6, 4, 0, Math.PI, false);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,1,16,6");
});

it("反向半圆（sweep=0）：中间那个 1 变成 0，终点仍是长小数", () => {
  const p = path();
  p.arc(20, 6, 4, 0, Math.PI, true);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,0,16,6.000000000000001");
  const p3 = pathRound(3);
  p3.arc(20, 6, 4, 0, Math.PI, true);
  assert.strictEqual(p3 + "", "M24,6A4,4,0,1,0,16,6");
});

it("整圈由两段 A 组成，取三位后字符串不变（本就是整数）", () => {
  const p = path();
  p.arc(20, 6, 4, 0, 2 * Math.PI, false);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,1,16,6A4,4,0,1,1,24,6");
  const p3 = pathRound(3);
  p3.arc(20, 6, 4, 0, 2 * Math.PI, false);
  assert.strictEqual(p3 + "", "M24,6A4,4,0,1,1,16,6A4,4,0,1,1,24,6");
});

// 圆角：从 (0,10) 出发，拐角 (12,10)，半径 2。
it("圆角走向 y=2：直线只到 x=10（12-10=2），弧停在竖 8（不落竖 2）", () => {
  const p = path();
  p.moveTo(0, 10);
  p.arcTo(12, 10, 12, 2, 2);
  assert.strictEqual(p + "", "M0,10L10,10A2,2,0,0,0,12,8");
  assert.match(p + "", /L/);
  assert.match(p + "", /A/);
  assert.doesNotMatch(p + "", /Z/);
  // 字符串里没有 6，也没有竖 2 那个落点
  assert.doesNotMatch(p + "", /6/);
  assert.strictEqual(8 - 2, 6); // 这 6 不在字符串里
});

it("圆角改走向 y=18：sweep 位 0 变成 1，弧停在竖 12（18-12=6 同样不在串里）", () => {
  const p = path();
  p.moveTo(0, 10);
  p.arcTo(12, 10, 12, 18, 2);
  assert.strictEqual(p + "", "M0,10L10,10A2,2,0,0,1,12,12");
  assert.doesNotMatch(p + "", /6/);
});

// 超过半圈：圆心 (20,6)、半径 4，从角 0 画到 π+0.4。三张同时留着。
it("超半圈不取整：M24,6A4,4,0,1,1,16.31575602398846,4.442326630765399", () => {
  const p = path();
  p.arc(20, 6, 4, 0, Math.PI + 0.4, false);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,1,16.31575602398846,4.442326630765399");
});

it("超半圈取四位（四舍五入，不是截断）：横 16.3158、竖 4.4423", () => {
  const p = pathRound(4);
  p.arc(20, 6, 4, 0, Math.PI + 0.4, false);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,1,16.3158,4.4423");
  // 截断会得到 16.3157，比单子上的 16.3158 少 0.0001
  const rawX = 16.31575602398846;
  assert.ok(Math.abs(16.3158 - rawX) < 0.0001);
  assert.strictEqual(+(16.3158 - 16.3157).toFixed(4), 0.0001);
});

it("超半圈取三位：横 16.316、竖 4.442", () => {
  const p = pathRound(3);
  p.arc(20, 6, 4, 0, Math.PI + 0.4, false);
  assert.strictEqual(p + "", "M24,6A4,4,0,1,1,16.316,4.442");
});

it("三个精度版本之间的差：三位横位比四位多 0.0002，四位竖位比三位多 0.0003", () => {
  assert.strictEqual(+(16.316 - 16.3158).toFixed(4), 0.0002);
  assert.strictEqual(+(4.4423 - 4.442).toFixed(4), 0.0003);
});

it("三条路径的字母不串门：台板只有 h/v/Z；半圆与整圈只有 A；圆角 L 和 A 都在", () => {
  const board = "M2,3h8v5h-8Z";
  const semi = "M24,6A4,4,0,1,1,16,6";
  const circle = "M24,6A4,4,0,1,1,16,6A4,4,0,1,1,24,6";
  const corner = "M0,10L10,10A2,2,0,0,0,12,8";
  assert.doesNotMatch(board, /[LA]/);
  assert.doesNotMatch(semi, /[hvLZ]/);
  assert.doesNotMatch(circle, /[hvLZ]/);
  assert.match(corner, /L/);
  assert.match(corner, /A/);
  assert.doesNotMatch(corner, /[hvZ]/);
});
