import { graphql } from '../gql';

export const CategoriesDocument = graphql(`
  query Categories {
    categories {
      id
      name
      slug
    }
  }
`);

export const ProductsDocument = graphql(`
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
`);

export const ProductDocument = graphql(`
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
`);

export const MeDocument = graphql(`
  query Me {
    me {
      id
      firstName
      lastName
      email
    }
  }
`);

export const OrdersDocument = graphql(`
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
`);

export const CheckoutResultDocument = graphql(`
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
`);

export const SignupDocument = graphql(`
  mutation Signup($input: SignupInput!) {
    signup(input: $input) {
      id
      firstName
    }
  }
`);

export const LoginDocument = graphql(`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      id
      firstName
    }
  }
`);

export const LogoutDocument = graphql(`
  mutation Logout {
    logout
  }
`);

export const CreateCheckoutSessionDocument = graphql(`
  mutation CreateCheckoutSession($items: [CartItemInput!]!) {
    createCheckoutSession(items: $items) {
      url
      demo
    }
  }
`);
