import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip, Legend,
} from "recharts";

export default function SkillRadar({ radar }) {
  const data = radar.map(r => ({
    skill: r.skill_name,
    "Auto-évaluation": r.self ?? 0,
    "Regard des autres": r.others_avg ?? 0,
  }));
  return (
    <div className="w-full h-[380px]" data-testid="skill-radar">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="78%">
          <PolarGrid stroke="#E5E0D8" />
          <PolarAngleAxis dataKey="skill" tick={{ fill: "#1A1A1A", fontSize: 11 }} />
          <PolarRadiusAxis angle={90} domain={[0, 5]} tick={{ fill: "#888", fontSize: 10 }} />
          <Radar name="Auto-évaluation" dataKey="Auto-évaluation"
                 stroke="#C86F53" fill="#C86F53" fillOpacity={0.18} strokeWidth={2} />
          <Radar name="Regard des autres" dataKey="Regard des autres"
                 stroke="#2C4C3B" fill="#5B7B7A" fillOpacity={0.32} strokeWidth={2} />
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E5E0D8", fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
