import React from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { num } from '../services/api'

const axis = { axisLine: false, tickLine: false, tick: { fontSize: 11, fill: '#b1b2bc' } }
const tip = {
  contentStyle: {
    background: '#18191f',
    border: '1px solid #3a3b46',
    borderRadius: 9,
    fontSize: 13,
  },
  itemStyle: { color: '#fff' },
  cursor: { fill: '#ffffff07' },
}
export function Bars({ items, title = 'Films', unit = '', percent = false, second, wide = false }) {
  const width = wide ? 130 : 90
  return (
    <div style={{ height: Math.max(92, items.length * (second ? 47 : 31) + 35) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={items} layout="vertical" margin={{ right: 18, left: 0 }}>
          <XAxis
            {...axis}
            type="number"
            unit={unit}
            domain={percent ? [0, 100] : [0, 'auto']}
            tickCount={4}
          />
          <YAxis {...axis} type="category" dataKey="name" width={width} interval={0} />
          <Tooltip {...tip} formatter={(v) => num(v) + unit} />
          {second && <Legend />}
          <Bar
            name={title}
            dataKey="value"
            fill="#ff484e"
            radius={[0, 4, 4, 0]}
            barSize={12}
            isAnimationActive={false}
          />
          {second && (
            <Bar
              name={second}
              dataKey="second"
              fill="#969eaf"
              radius={[0, 4, 4, 0]}
              barSize={12}
              isAnimationActive={false}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
export function Trend({ items }) {
  return (
    <ResponsiveContainer width="100%" height={270}>
      <LineChart data={items} margin={{ right: 20, top: 8 }}>
        <CartesianGrid stroke="#292b33" vertical={false} />
        <XAxis {...axis} dataKey="name" minTickGap={25} />
        <YAxis {...axis} width={40} />
        <Tooltip {...tip} />
        <Line
          type="linear"
          dataKey="value"
          name="Films"
          stroke="#ff484e"
          strokeWidth={2.2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
