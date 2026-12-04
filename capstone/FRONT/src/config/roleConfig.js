import {
  Activity,
  BrainCircuit,
  ChartNoAxesCombined,
  CircleDollarSign,
  Database,
  Lightbulb,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  PieChart,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

export const roles = ["Marketing", "CRM", "Sales", "Product"];

const marketingSections = [
  {
    label: "Shared",
    items: [
      { name: "Executive Overview", icon: LayoutDashboard },
      { name: "Customers", icon: Users },
      { name: "Ask the Data", icon: MessageSquare },
      { name: "Branch & Regional Intelligence", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Marketing",
    items: [
      { name: "Campaign Management", icon: Megaphone },
      { name: "Campaign Performance", icon: Activity },
      { name: "Audience Analytics", icon: Users },
      { name: "Channel Analytics", icon: ChartNoAxesCombined },
      { name: "Campaign Optimization", icon: BrainCircuit },
      { name: "Next Best Offer", icon: Target },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Data Operations", icon: Database },
      { name: "Audit & Logs", icon: ShieldCheck },
      { name: "Settings", icon: Settings },
    ],
  },
];

const crmSections = [
  {
    label: "Shared",
    items: [
      { name: "Executive Overview", icon: LayoutDashboard },
      { name: "Customers", icon: Users },
      { name: "Ask the Data", icon: MessageSquare },
      { name: "Branch & Regional Intelligence", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "CRM",
    items: [
      { name: "Customer Segmentation", icon: PieChart },
      { name: "Customer Lifecycle", icon: Activity },
      { name: "Churn Intelligence", icon: BrainCircuit },
      { name: "CLV & Profitability", icon: Wallet },
      { name: "Renewal & Retention", icon: Target },
      { name: "Customer Action Center", icon: Users },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Data Operations", icon: Database },
      { name: "Audit & Logs", icon: ShieldCheck },
      { name: "Settings", icon: Settings },
    ],
  },
];

const salesSections = [
  {
    label: "Shared",
    items: [
      { name: "Executive Overview", icon: LayoutDashboard },
      { name: "Customers", icon: Users },
      { name: "Ask the Data", icon: MessageSquare },
      { name: "Branch & Regional Intelligence", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Sales",
    items: [
      { name: "Sales Performance", icon: Receipt },
      { name: "Revenue Analysis", icon: CircleDollarSign },
      { name: "Sales Opportunities", icon: Lightbulb },
      { name: "Next Best Offer", icon: Target },
      { name: "Product Cross-Sell", icon: ShoppingCart },
      { name: "Revenue Simulator", icon: TrendingUp },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Data Operations", icon: Database },
      { name: "Audit & Logs", icon: ShieldCheck },
      { name: "Settings", icon: Settings },
    ],
  },
];

const productSections = [
  {
    label: "Shared",
    items: [
      { name: "Executive Overview", icon: LayoutDashboard },
      { name: "Customers", icon: Users },
      { name: "Ask the Data", icon: MessageSquare },
      { name: "Branch & Regional Intelligence", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Product",
    items: [
      { name: "Product Performance", icon: Activity },
      { name: "Product Portfolio", icon: Package },
      { name: "Product Analysis", icon: PieChart },
      { name: "Product Affinity", icon: ShoppingCart },
      { name: "Product Eligibility", icon: ShieldCheck },
      { name: "Product Insights", icon: Lightbulb },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Data Operations", icon: Database },
      { name: "Audit & Logs", icon: ShieldCheck },
      { name: "Settings", icon: Settings },
    ],
  },
];

export const roleConfigurations = {
  Marketing: {
    sections: marketingSections,
    defaultPage: "Campaign Management",
    implemented: true,
  },
  CRM: {
    sections: crmSections,
    defaultPage: "Customer Segmentation",
    implemented: true,
  },
  Sales: {
    sections: salesSections,
    defaultPage: "Sales Performance",
    implemented: true,
  },
  Product: {
    sections: productSections,
    defaultPage: "Product Performance",
    implemented: true,
  },
};
