export const typeDefs = /* GraphQL */ `
  type Category {
    id: ID!
    name: String!
    slug: String!
  }

  type Product {
    id: ID!
    name: String!
    slug: String!
    tagline: String!
    description: String!
    image: String!
    imageAlt: String!
    "Price in integer cents (USD)."
    priceCents: Int!
    "Units in stock."
    quantity: Int!
    inStock: Boolean!
    category: Category!
  }

  type OrderItem {
    productId: ID!
    slug: String!
    name: String!
    image: String!
    imageAlt: String!
    priceCents: Int!
    quantity: Int!
  }

  type Order {
    id: ID!
    "ISO 8601 timestamp."
    purchasedAt: String!
    items: [OrderItem!]!
    totalCents: Int!
    itemCount: Int!
  }

  type User {
    id: ID!
    firstName: String!
    lastName: String!
    email: String!
    orders: [Order!]!
  }

  enum ProductSort {
    FEATURED
    PRICE_ASC
    PRICE_DESC
    NAME
  }

  input ProductFilter {
    "Category slug."
    category: String
    "Case-insensitive name search."
    search: String
    inStockOnly: Boolean
    sort: ProductSort
  }

  input SignupInput {
    firstName: String!
    lastName: String!
    email: String!
    password: String!
  }

  input CartItemInput {
    productId: ID!
    quantity: Int!
  }

  type CheckoutSession {
    "Where to send the shopper next: Stripe Checkout, or the success page in demo mode."
    url: String!
    demo: Boolean!
  }

  type Query {
    categories: [Category!]!
    products(filter: ProductFilter): [Product!]!
    product(slug: String!): Product
    me: User
    "Confirms a Stripe Checkout Session (recording the order once) and returns it."
    checkoutResult(sessionId: String!): Order
  }

  type Mutation {
    signup(input: SignupInput!): User!
    login(email: String!, password: String!): User!
    logout: Boolean!
    createCheckoutSession(items: [CartItemInput!]!): CheckoutSession!
  }
`;
