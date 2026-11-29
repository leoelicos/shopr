/* eslint-disable */
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type CartItemInput = {
  productId: string;
  quantity: number;
};

export type ProductFilter = {
  /** Category slug. */
  category?: string | null | undefined;
  inStockOnly?: boolean | null | undefined;
  /** Case-insensitive name search. */
  search?: string | null | undefined;
  sort?: ProductSort | null | undefined;
};

export type ProductSort =
  | 'FEATURED'
  | 'NAME'
  | 'PRICE_ASC'
  | 'PRICE_DESC';

export type SignupInput = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

export type CategoriesQueryVariables = Exact<{ [key: string]: never; }>;


export type CategoriesQuery = { categories: Array<{ id: string, name: string, slug: string }> };

export type ProductsQueryVariables = Exact<{
  filter?: ProductFilter | null | undefined;
}>;


export type ProductsQuery = { products: Array<{ id: string, name: string, slug: string, tagline: string, image: string, imageAlt: string, priceCents: number, quantity: number, inStock: boolean, category: { name: string, slug: string } }> };

export type ProductQueryVariables = Exact<{
  slug: string;
}>;


export type ProductQuery = { product: { id: string, name: string, slug: string, tagline: string, description: string, image: string, imageAlt: string, priceCents: number, quantity: number, inStock: boolean, category: { name: string, slug: string } } | null };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { me: { id: string, firstName: string, lastName: string, email: string } | null };

export type OrdersQueryVariables = Exact<{ [key: string]: never; }>;


export type OrdersQuery = { me: { id: string, orders: Array<{ id: string, purchasedAt: string, totalCents: number, itemCount: number, items: Array<{ productId: string, slug: string, name: string, image: string, imageAlt: string, priceCents: number, quantity: number }> }> } | null };

export type CheckoutResultQueryVariables = Exact<{
  sessionId: string;
}>;


export type CheckoutResultQuery = { checkoutResult: { id: string, purchasedAt: string, totalCents: number, itemCount: number, items: Array<{ productId: string, slug: string, name: string, image: string, imageAlt: string, priceCents: number, quantity: number }> } | null };

export type SignupMutationVariables = Exact<{
  input: SignupInput;
}>;


export type SignupMutation = { signup: { id: string, firstName: string } };

export type LoginMutationVariables = Exact<{
  email: string;
  password: string;
}>;


export type LoginMutation = { login: { id: string, firstName: string } };

export type LogoutMutationVariables = Exact<{ [key: string]: never; }>;


export type LogoutMutation = { logout: boolean };

export type CreateCheckoutSessionMutationVariables = Exact<{
  items: Array<CartItemInput> | CartItemInput;
}>;


export type CreateCheckoutSessionMutation = { createCheckoutSession: { url: string, demo: boolean } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}

export const CategoriesDocument = new TypedDocumentString(`
    query Categories {
  categories {
    id
    name
    slug
  }
}
    `) as unknown as TypedDocumentString<CategoriesQuery, CategoriesQueryVariables>;
export const ProductsDocument = new TypedDocumentString(`
    query Products($filter: ProductFilter) {
  products(filter: $filter) {
    id
    name
    slug
    tagline
    image
    imageAlt
    priceCents
    quantity
    inStock
    category {
      name
      slug
    }
  }
}
    `) as unknown as TypedDocumentString<ProductsQuery, ProductsQueryVariables>;
export const ProductDocument = new TypedDocumentString(`
    query Product($slug: String!) {
  product(slug: $slug) {
    id
    name
    slug
    tagline
    description
    image
    imageAlt
    priceCents
    quantity
    inStock
    category {
      name
      slug
    }
  }
}
    `) as unknown as TypedDocumentString<ProductQuery, ProductQueryVariables>;
export const MeDocument = new TypedDocumentString(`
    query Me {
  me {
    id
    firstName
    lastName
    email
  }
}
    `) as unknown as TypedDocumentString<MeQuery, MeQueryVariables>;
export const OrdersDocument = new TypedDocumentString(`
    query Orders {
  me {
    id
    orders {
      id
      purchasedAt
      totalCents
      itemCount
      items {
        productId
        slug
        name
        image
        imageAlt
        priceCents
        quantity
      }
    }
  }
}
    `) as unknown as TypedDocumentString<OrdersQuery, OrdersQueryVariables>;
export const CheckoutResultDocument = new TypedDocumentString(`
    query CheckoutResult($sessionId: String!) {
  checkoutResult(sessionId: $sessionId) {
    id
    purchasedAt
    totalCents
    itemCount
    items {
      productId
      slug
      name
      image
      imageAlt
      priceCents
      quantity
    }
  }
}
    `) as unknown as TypedDocumentString<CheckoutResultQuery, CheckoutResultQueryVariables>;
export const SignupDocument = new TypedDocumentString(`
    mutation Signup($input: SignupInput!) {
  signup(input: $input) {
    id
    firstName
  }
}
    `) as unknown as TypedDocumentString<SignupMutation, SignupMutationVariables>;
export const LoginDocument = new TypedDocumentString(`
    mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    id
    firstName
  }
}
    `) as unknown as TypedDocumentString<LoginMutation, LoginMutationVariables>;
export const LogoutDocument = new TypedDocumentString(`
    mutation Logout {
  logout
}
    `) as unknown as TypedDocumentString<LogoutMutation, LogoutMutationVariables>;
export const CreateCheckoutSessionDocument = new TypedDocumentString(`
    mutation CreateCheckoutSession($items: [CartItemInput!]!) {
  createCheckoutSession(items: $items) {
    url
    demo
  }
}
    `) as unknown as TypedDocumentString<CreateCheckoutSessionMutation, CreateCheckoutSessionMutationVariables>;